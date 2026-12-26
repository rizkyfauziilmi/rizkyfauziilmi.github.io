// @vitest-environment jsdom
import {
  FINGERPRINT_ENROLL_CANCELLED_MESSAGE,
  FINGERPRINT_ENROLL_ERROR_MESSAGE,
  FINGERPRINT_ENROLL_INVALID_STATE_MESSAGE,
  FINGERPRINT_INVALID_CREDENTIAL_MESSAGE,
  FINGERPRINT_UNSUPPORTED_MESSAGE,
  FINGERPRINT_VERIFY_CANCELLED_MESSAGE,
  FINGERPRINT_VERIFY_ERROR_MESSAGE,
  createFingerprintCredential,
  isFingerprintUnlockSupported,
  verifyFingerprintCredential,
} from "@/lib/session/fingerprint"
import { USER } from "@/lib/session/profile"

type PlatformAuthenticatorMethod = () => Promise<boolean>

const secureContextDescriptor = Object.getOwnPropertyDescriptor(
  window,
  "isSecureContext"
)
const credentialsDescriptor = Object.getOwnPropertyDescriptor(
  navigator,
  "credentials"
)

function restoreProperty(
  target: object,
  property: string,
  descriptor: PropertyDescriptor | undefined
) {
  if (descriptor) {
    Object.defineProperty(target, property, descriptor)
  } else {
    Reflect.deleteProperty(target, property)
  }
}

function setSecureContext(value: boolean | undefined) {
  Object.defineProperty(window, "isSecureContext", {
    configurable: true,
    value,
  })
}

function setCredentials(value: unknown) {
  Object.defineProperty(navigator, "credentials", {
    configurable: true,
    value,
  })
}

function stubPublicKeyCredential(
  available?: PlatformAuthenticatorMethod | null
) {
  if (available === undefined) {
    vi.stubGlobal("PublicKeyCredential", undefined)
    return
  }
  if (available === null) {
    vi.stubGlobal("PublicKeyCredential", {})
    return
  }
  vi.stubGlobal("PublicKeyCredential", {
    isUserVerifyingPlatformAuthenticatorAvailable: available,
  })
}

function stubSecureBrowser(
  available: PlatformAuthenticatorMethod = () => Promise.resolve(true)
) {
  setSecureContext(true)
  stubPublicKeyCredential(available)
}

function toBase64Url(bytes: Uint8Array) {
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "")
}

function encodeText(text: string) {
  return new TextEncoder().encode(text).buffer as ArrayBuffer
}

function toBytes(source: BufferSource) {
  if (source instanceof Uint8Array) return source
  if (source instanceof ArrayBuffer) return new Uint8Array(source)
  return new Uint8Array(source.buffer, source.byteOffset, source.byteLength)
}

function makeCredential(
  challenge: BufferSource,
  expectedType: "webauthn.create" | "webauthn.get",
  options: {
    clientData?: string | Record<string, unknown>
    rawId?: Uint8Array
    type?: string
  } = {}
) {
  const challengeBytes = toBytes(challenge)
  const rawId = options.rawId ?? new Uint8Array([1, 2, 3])
  const clientData = options.clientData ?? {
    type: expectedType,
    challenge: toBase64Url(challengeBytes),
    origin: window.location.origin,
  }
  const json =
    typeof clientData === "string" ? clientData : JSON.stringify(clientData)
  return {
    type: options.type ?? "public-key",
    rawId: rawId.slice().buffer,
    response: { clientDataJSON: encodeText(json) },
  } as unknown as Credential
}

function setupCreate(
  create: (options: CredentialCreationOptions) => Promise<Credential | null>
) {
  stubSecureBrowser()
  setCredentials({ create, get: vi.fn() })
  return create
}

function setupVerify(
  get: (options: CredentialRequestOptions) => Promise<Credential | null>
) {
  stubSecureBrowser()
  setCredentials({ create: vi.fn(), get })
  return get
}

describe("fingerprint helpers", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    restoreProperty(window, "isSecureContext", secureContextDescriptor)
    restoreProperty(navigator, "credentials", credentialsDescriptor)
  })

  describe("isFingerprintUnlockSupported", () => {
    it("requires a secure context with credentials support", async () => {
      stubPublicKeyCredential(() => Promise.resolve(true))
      setCredentials({})
      setSecureContext(false)
      expect(await isFingerprintUnlockSupported()).toBe(false)

      setSecureContext(true)
      setCredentials(undefined)
      expect(await isFingerprintUnlockSupported()).toBe(false)

      setCredentials({})
      expect(await isFingerprintUnlockSupported()).toBe(true)
    })

    it("returns false when window or navigator is unavailable", async () => {
      stubPublicKeyCredential(() => Promise.resolve(true))
      setCredentials({})
      setSecureContext(true)

      vi.stubGlobal("window", undefined)
      expect(await isFingerprintUnlockSupported()).toBe(false)
      vi.unstubAllGlobals()
      stubPublicKeyCredential(() => Promise.resolve(true))

      vi.stubGlobal("navigator", undefined)
      expect(await isFingerprintUnlockSupported()).toBe(false)
    })

    it("returns false when the platform authenticator API is missing", async () => {
      setSecureContext(true)
      setCredentials({})

      stubPublicKeyCredential(undefined)
      expect(await isFingerprintUnlockSupported()).toBe(false)

      stubPublicKeyCredential(null)
      expect(await isFingerprintUnlockSupported()).toBe(false)
    })

    it("reports platform authenticator availability and handles rejection", async () => {
      setSecureContext(true)
      setCredentials({})

      stubPublicKeyCredential(() => Promise.resolve(false))
      expect(await isFingerprintUnlockSupported()).toBe(false)

      const check = vi.fn(() => Promise.resolve(true))
      stubPublicKeyCredential(check)
      expect(await isFingerprintUnlockSupported()).toBe(true)
      expect(check).toHaveBeenCalledTimes(1)

      stubPublicKeyCredential(() => Promise.reject(new Error("blocked")))
      expect(await isFingerprintUnlockSupported()).toBe(false)
    })
  })

  describe("createFingerprintCredential", () => {
    it("rejects when platform authentication is unavailable", async () => {
      stubSecureBrowser(() => Promise.resolve(false))
      const create = vi.fn()
      setCredentials({ create, get: vi.fn() })

      await expect(createFingerprintCredential(USER)).rejects.toThrow(
        FINGERPRINT_UNSUPPORTED_MESSAGE
      )
      expect(create).not.toHaveBeenCalled()
    })

    it("requests a platform credential and returns its base64url id", async () => {
      const rawId = new Uint8Array([9, 8, 7, 6])
      const create = vi.fn(
        (options: CredentialCreationOptions): Promise<Credential> => {
          const publicKey = options.publicKey!
          expect(publicKey.rp).toEqual({ name: "KyraOS" })
          expect(publicKey.user.name).toBe(USER.username)
          expect(publicKey.user.displayName).toBe(USER.name)
          expect((publicKey.challenge as Uint8Array).length).toBe(32)
          expect((publicKey.user.id as Uint8Array).length).toBe(32)
          expect(publicKey.pubKeyCredParams).toEqual([
            { type: "public-key", alg: -7 },
            { type: "public-key", alg: -257 },
          ])
          expect(publicKey.authenticatorSelection).toEqual({
            authenticatorAttachment: "platform",
            residentKey: "discouraged",
            userVerification: "required",
          })
          expect(publicKey.attestation).toBe("none")
          expect(publicKey.timeout).toBe(60_000)
          return Promise.resolve(
            makeCredential(publicKey.challenge, "webauthn.create", { rawId })
          )
        }
      )
      setupCreate(create)

      const credentialId = await createFingerprintCredential(USER)

      expect(credentialId).toBe(toBase64Url(rawId))
      expect(credentialId).not.toMatch(/[+/=]/)
      expect(create).toHaveBeenCalledTimes(1)
    })

    it("rejects missing or non-public-key credentials", async () => {
      const create = setupCreate(vi.fn(() => Promise.resolve(null)))
      await expect(createFingerprintCredential(USER)).rejects.toThrow(
        FINGERPRINT_ENROLL_ERROR_MESSAGE
      )
      expect(create).toHaveBeenCalledTimes(1)

      setupCreate(
        vi.fn((options) =>
          Promise.resolve(
            makeCredential(options.publicKey!.challenge, "webauthn.create", {
              type: "password",
            })
          )
        )
      )
      await expect(createFingerprintCredential(USER)).rejects.toThrow(
        FINGERPRINT_ENROLL_ERROR_MESSAGE
      )
    })

    it.each<[string, string | Record<string, unknown>]>([
      ["wrong type", { type: "webauthn.get" }],
      ["wrong challenge", { challenge: "different" }],
      ["wrong origin", { origin: "https://evil.example" }],
      ["invalid JSON", "{not-json"],
      ["null JSON", "null"],
    ])("rejects an enrollment response with %s", async (_label, override) => {
      setupCreate(
        vi.fn((options) => {
          const challenge = options.publicKey!.challenge
          const clientData =
            typeof override === "string"
              ? override
              : {
                  type: "webauthn.create",
                  challenge: toBase64Url(toBytes(challenge)),
                  origin: window.location.origin,
                  ...override,
                }
          return Promise.resolve(
            makeCredential(challenge, "webauthn.create", { clientData })
          )
        })
      )

      await expect(createFingerprintCredential(USER)).rejects.toThrow(
        FINGERPRINT_ENROLL_ERROR_MESSAGE
      )
    })

    it.each<[string, string]>([
      ["NotAllowedError", FINGERPRINT_ENROLL_CANCELLED_MESSAGE],
      ["AbortError", FINGERPRINT_ENROLL_CANCELLED_MESSAGE],
      ["TimeoutError", FINGERPRINT_ENROLL_CANCELLED_MESSAGE],
      ["SecurityError", FINGERPRINT_UNSUPPORTED_MESSAGE],
      ["NotSupportedError", FINGERPRINT_UNSUPPORTED_MESSAGE],
      ["InvalidStateError", FINGERPRINT_ENROLL_INVALID_STATE_MESSAGE],
      ["UnknownError", FINGERPRINT_ENROLL_ERROR_MESSAGE],
    ])("maps %s during enrollment", async (name, message) => {
      const error = new Error("failed")
      error.name = name
      setupCreate(vi.fn(() => Promise.reject(error)))

      await expect(createFingerprintCredential(USER)).rejects.toThrow(message)
    })

    it("maps non-object enrollment errors to the default message", async () => {
      setupCreate(vi.fn(() => Promise.reject("failed")))

      await expect(createFingerprintCredential(USER)).rejects.toThrow(
        FINGERPRINT_ENROLL_ERROR_MESSAGE
      )
    })

    it("rejects when secure random bytes are unavailable", async () => {
      stubSecureBrowser()
      setCredentials({ create: vi.fn(), get: vi.fn() })
      vi.stubGlobal("crypto", undefined)

      await expect(createFingerprintCredential(USER)).rejects.toThrow(
        FINGERPRINT_UNSUPPORTED_MESSAGE
      )

      vi.stubGlobal("crypto", {})
      await expect(createFingerprintCredential(USER)).rejects.toThrow(
        FINGERPRINT_UNSUPPORTED_MESSAGE
      )
    })
  })

  describe("verifyFingerprintCredential", () => {
    const credentialId = toBase64Url(new Uint8Array([4, 5, 6]))

    it("rejects when platform authentication is unavailable", async () => {
      stubSecureBrowser(() => Promise.resolve(false))
      const get = vi.fn()
      setCredentials({ create: vi.fn(), get })

      await expect(verifyFingerprintCredential(credentialId)).rejects.toThrow(
        FINGERPRINT_UNSUPPORTED_MESSAGE
      )
      expect(get).not.toHaveBeenCalled()
    })

    it("rejects malformed and empty credential ids", async () => {
      setupVerify(vi.fn(() => Promise.resolve(null)))

      await expect(verifyFingerprintCredential("!!!")).rejects.toThrow(
        FINGERPRINT_VERIFY_ERROR_MESSAGE
      )
      await expect(verifyFingerprintCredential("")).rejects.toThrow(
        FINGERPRINT_VERIFY_ERROR_MESSAGE
      )
    })

    it("requests verification with the stored credential and required user verification", async () => {
      const credentialBytes = new Uint8Array([4, 5, 6])
      const get = vi.fn(
        (options: CredentialRequestOptions): Promise<Credential> => {
          const publicKey = options.publicKey!
          expect(publicKey.userVerification).toBe("required")
          expect(publicKey.timeout).toBe(60_000)
          expect((publicKey.challenge as Uint8Array).length).toBe(32)
          expect(publicKey.allowCredentials).toHaveLength(1)
          expect(publicKey.allowCredentials![0]).toMatchObject({
            type: "public-key",
            transports: ["internal"],
          })
          expect(
            Array.from(publicKey.allowCredentials![0].id as Uint8Array)
          ).toEqual([4, 5, 6])
          return Promise.resolve(
            makeCredential(publicKey.challenge, "webauthn.get", {
              rawId: credentialBytes,
            })
          )
        }
      )
      setupVerify(get)

      await expect(
        verifyFingerprintCredential(credentialId)
      ).resolves.toBeUndefined()
      expect(get).toHaveBeenCalledTimes(1)
    })

    it("rejects null, wrong-type, or mismatched assertions", async () => {
      setupVerify(vi.fn(() => Promise.resolve(null)))
      await expect(verifyFingerprintCredential(credentialId)).rejects.toThrow(
        FINGERPRINT_VERIFY_ERROR_MESSAGE
      )

      setupVerify(
        vi.fn((options) =>
          Promise.resolve(
            makeCredential(options.publicKey!.challenge, "webauthn.get", {
              rawId: new Uint8Array([4, 5, 6]),
              type: "password",
            })
          )
        )
      )
      await expect(verifyFingerprintCredential(credentialId)).rejects.toThrow(
        FINGERPRINT_VERIFY_ERROR_MESSAGE
      )

      setupVerify(
        vi.fn((options) =>
          Promise.resolve(
            makeCredential(options.publicKey!.challenge, "webauthn.get", {
              rawId: new Uint8Array([9, 5, 6]),
            })
          )
        )
      )
      await expect(verifyFingerprintCredential(credentialId)).rejects.toThrow(
        FINGERPRINT_VERIFY_ERROR_MESSAGE
      )

      setupVerify(
        vi.fn((options) =>
          Promise.resolve(
            makeCredential(options.publicKey!.challenge, "webauthn.get", {
              rawId: new Uint8Array([4, 5]),
            })
          )
        )
      )
      await expect(verifyFingerprintCredential(credentialId)).rejects.toThrow(
        FINGERPRINT_VERIFY_ERROR_MESSAGE
      )
    })

    it("rejects an assertion with mismatched client data", async () => {
      setupVerify(
        vi.fn((options) =>
          Promise.resolve(
            makeCredential(options.publicKey!.challenge, "webauthn.get", {
              rawId: new Uint8Array([4, 5, 6]),
              clientData: {
                type: "webauthn.get",
                challenge: "different",
                origin: window.location.origin,
              },
            })
          )
        )
      )

      await expect(verifyFingerprintCredential(credentialId)).rejects.toThrow(
        FINGERPRINT_VERIFY_ERROR_MESSAGE
      )
    })

    it.each<[string, string]>([
      ["NotAllowedError", FINGERPRINT_VERIFY_CANCELLED_MESSAGE],
      ["AbortError", FINGERPRINT_VERIFY_CANCELLED_MESSAGE],
      ["TimeoutError", FINGERPRINT_VERIFY_CANCELLED_MESSAGE],
      ["SecurityError", FINGERPRINT_UNSUPPORTED_MESSAGE],
      ["InvalidStateError", FINGERPRINT_INVALID_CREDENTIAL_MESSAGE],
      ["UnknownError", FINGERPRINT_VERIFY_ERROR_MESSAGE],
    ])("maps %s during verification", async (name, message) => {
      const error = new Error("failed")
      error.name = name
      setupVerify(vi.fn(() => Promise.reject(error)))

      await expect(verifyFingerprintCredential(credentialId)).rejects.toThrow(
        message
      )
    })

    it("maps non-object verification errors to the default message", async () => {
      setupVerify(vi.fn(() => Promise.reject("failed")))

      await expect(verifyFingerprintCredential(credentialId)).rejects.toThrow(
        FINGERPRINT_VERIFY_ERROR_MESSAGE
      )
    })
  })
})
