/** Static game metadata shown in the Game Library. */
export type SteamGame = {
  kind: "steam"
  appId: number
  title: string
  headerImage: string
  heroImage: string
  capsuleImage: string
  logoImage: string | null
  shortDescription: string
  genres: string[]
  releaseDate: string
}

/** Local entry that opens the built-in arcade mini games. */
export type ArcadeGame = {
  kind: "arcade"
  title: string
  shortDescription: string
  genres: string[]
  releaseDate: string
}

/** A Steam favorite or the local arcade entry. */
export type Game = SteamGame | ArcadeGame

/** Curated favorite games extracted once from the Steam Store API. */
export const GAME_CATALOG: Game[] = [
  {
    kind: "steam",
    appId: 289650,
    title: "Assassin's Creed® Unity",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/289650/header.jpg?t=1786632648",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/289650/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/289650/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/289650/logo.png",
    shortDescription:
      "Paris, 1789. In this action-adventure game, experience the French Revolution through the eyes of Arno Dorian. Become an Assassin and expose the true powers behind the Revolution for the fate of a nation.",
    genres: ["Action", "Adventure"],
    releaseDate: "12 Nov, 2014",
  },
  {
    kind: "steam",
    appId: 1868140,
    title: "DAVE THE DIVER",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1868140/81bdb3bce15d27ca1b4554a642d91096e89be229/header.jpg?t=1791478061",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1868140/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1868140/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1868140/logo.png",
    shortDescription:
      "DAVE THE DIVER is a casual, singleplayer adventure RPG featuring deep-sea exploration and fishing during the day and sushi restaurant management at night. Join Dave and his quirky friends as they seek to uncover the secrets of the mysterious Blue Hole.",
    genres: ["Adventure", "Casual", "RPG", "Simulation"],
    releaseDate: "28 Jun, 2023",
  },
  {
    kind: "steam",
    appId: 3320,
    title: "Insaniquarium Deluxe",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3320/header.jpg?t=1615205929",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3320/header.jpg?t=1615205929",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3320/header.jpg?t=1615205929",
    logoImage: null,
    shortDescription:
      "The craziest aquarium game ever! Tend to your fish, keep them happy and they'll reward you with coins and jewels. Buy tank upgrades or egg parts which hatch different in-tank pets. These pets can help you feed your fish, collect coins, or even protect against the aliens that will invade your tank.",
    genres: ["Casual"],
    releaseDate: "30 Aug, 2006",
  },
  {
    kind: "steam",
    appId: 412830,
    title: "STEINS;GATE",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/412830/header.jpg?t=1715703398",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/412830/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/412830/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/412830/logo.png",
    shortDescription:
      "Developed by 5pb. and Nitroplus, STEINS;GATE was awarded Famitsu magazine's coveted annual Game of Excellence award and was voted one of the most emotionally charged “tear-inducing games” ever made, in a Famitsu poll. It is a gripping and moving Visual Novel, which has already spawned manga and anime adaptations.",
    genres: ["Adventure"],
    releaseDate: "8 Sep, 2016",
  },
  {
    kind: "steam",
    appId: 413150,
    title: "Stardew Valley",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/413150/header.jpg?t=1786554168",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/413150/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/413150/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/413150/logo.png",
    shortDescription:
      "You've inherited your grandfather's old farm plot in Stardew Valley. Armed with hand-me-down tools and a few coins, you set out to begin your new life. Can you learn to live off the land and turn these overgrown fields into a thriving home?",
    genres: ["Indie", "RPG", "Simulation"],
    releaseDate: "26 Feb, 2016",
  },
  {
    kind: "steam",
    appId: 206440,
    title: "To the Moon",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/206440/header.jpg?t=1792212569",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/206440/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/206440/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/206440/logo.png",
    shortDescription:
      "A story-driven experience about two doctors traversing backwards through a dying man's memories to artificially fulfill his last wish.",
    genres: ["Adventure", "Indie", "RPG"],
    releaseDate: "7 Sep, 2012",
  },
  {
    kind: "steam",
    appId: 447040,
    title: "Watch_Dogs® 2",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/447040/header.jpg?t=1751986887",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/447040/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/447040/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/447040/logo.png",
    shortDescription:
      "Welcome to San Francisco. Play as Marcus, a brilliant young hacker, and join the most notorious hacker group, DedSec. Your objective: execute the biggest hack of history.",
    genres: ["Action", "Adventure"],
    releaseDate: "28 Nov, 2016",
  },
  {
    kind: "steam",
    appId: 433340,
    title: "Slime Rancher",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/433340/header.jpg?t=1758651509",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/433340/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/433340/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/433340/logo.png",
    shortDescription:
      "Slime Rancher is the tale of Beatrix LeBeau, a plucky, young rancher who sets out for a life a thousand light years away from Earth on the ‘Far, Far Range’ where she tries her hand at making a living wrangling slimes.",
    genres: ["Action", "Adventure", "Indie", "Simulation"],
    releaseDate: "1 Aug, 2017",
  },
  {
    kind: "steam",
    appId: 620,
    title: "Portal 2",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/620/faffc0f560786e2f05104a8d2fac837c6969bf13/header.jpg?t=1790187113",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/620/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/620/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/620/logo.png",
    shortDescription:
      'The "Perpetual Testing Initiative" has been expanded to allow you to design co-op puzzles for you and your friends!',
    genres: ["Action", "Adventure"],
    releaseDate: "18 Apr, 2011",
  },
  {
    kind: "steam",
    appId: 1057090,
    title: "Ori and the Will of the Wisps",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1057090/header.jpg?t=1759530749",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1057090/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1057090/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1057090/logo.png",
    shortDescription:
      "Play the critically acclaimed masterpiece. Embark on a new journey in a vast, exotic world where you’ll encounter towering enemies and challenging puzzles on your quest to unravel Ori’s destiny.",
    genres: ["Action"],
    releaseDate: "10 Mar, 2020",
  },
  {
    kind: "steam",
    appId: 550,
    title: "Left 4 Dead 2",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/550/header.jpg?t=1772742214",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/550/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/550/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/550/logo.png",
    shortDescription:
      "Set in the zombie apocalypse, Left 4 Dead 2 is a co-operative action horror FPS takes you and your friends through the cities, swamps and cemeteries of the Deep South, from Savannah to New Orleans across five expansive campaigns.",
    genres: ["Action"],
    releaseDate: "16 Nov, 2009",
  },
  {
    kind: "steam",
    appId: 33100,
    title: "Alien Shooter",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/33100/header.jpg?t=1797506112",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/33100/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/33100/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/33100/logo.png",
    shortDescription:
      "The endless darkness and the somber, long passages of a military complex have become the abode of evil, thousands of blood-thirsty creatures fill its offices, storehouses and mysterious laboratories. About 1,000 monsters on each map, showing up to 100 monsters simultaneously on one playing screen.",
    genres: [
      "Action",
      "Adventure",
      "Casual",
      "Indie",
      "Massively Multiplayer",
      "RPG",
      "Strategy",
    ],
    releaseDate: "27 May, 2009",
  },
  {
    kind: "steam",
    appId: 200260,
    title: "Batman: Arkham City - Game of the Year Edition",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/200260/header.jpg?t=1794604828",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/200260/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/200260/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/200260/logo.png",
    shortDescription:
      "Get Batman: Arkham City and all DLC for one low price with the release of the GOTY Edition!",
    genres: ["Action", "Adventure"],
    releaseDate: "7 Sep, 2012",
  },
  {
    kind: "steam",
    appId: 48000,
    title: "LIMBO",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/48000/header.jpg?t=1761819450",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/48000/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/48000/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/48000/logo.png",
    shortDescription: "Uncertain of his sister's fate, a boy enters LIMBO",
    genres: ["Action", "Adventure", "Indie"],
    releaseDate: "Aug 2, 2011",
  },
  {
    kind: "steam",
    appId: 2835570,
    title: "Buckshot Roulette",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2835570/header.jpg?t=1797423320",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2835570/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2835570/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2835570/logo.png",
    shortDescription:
      "Play Russian roulette with a 12-gauge shotgun. Four enter. One leaves. Roll the dice with your life. Good luck!",
    genres: ["Action", "Indie", "Simulation"],
    releaseDate: "4 Apr, 2024",
  },
  {
    kind: "steam",
    appId: 1222140,
    title: "Detroit: Become Human",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1222140/header.jpg?t=1667468479",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1222140/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1222140/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1222140/logo.png",
    shortDescription:
      "Detroit: Become Human puts the destiny of both mankind and androids in your hands, taking you to a near future where machines have become more intelligent than humans. Every choice you make affects the outcome of the game, with one of the most intricately branching narratives ever created.",
    genres: ["Action", "Adventure"],
    releaseDate: "18 Jun, 2020",
  },
  {
    kind: "steam",
    appId: 242760,
    title: "The Forest",
    headerImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/242760/header.jpg?t=1699381053",
    heroImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/242760/library_hero.jpg",
    capsuleImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/242760/library_600x900.jpg",
    logoImage:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/242760/logo.png",
    shortDescription:
      "As the lone survivor of a passenger jet crash, you find yourself in a mysterious forest battling to stay alive against a society of cannibalistic mutants. Build, explore, survive in this terrifying first person survival horror simulator.",
    genres: ["Action", "Adventure", "Indie", "Simulation"],
    releaseDate: "30 Apr, 2018",
  },
  {
    kind: "arcade",
    title: "Pocket Arcade",
    shortDescription:
      "Five tiny browser games built into the library: Brick Basher, Merge 2048, Minefield, Sky Hopper, and Memory Match. No downloads or Steam required.",
    genres: ["Arcade", "Puzzle"],
    releaseDate: "Built in",
  },
]
