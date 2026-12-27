import { Info, Scale } from "lucide-react"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ReleaseNotesSection } from "@/features/settings/components/release-notes-section"
import { SettingsSection } from "@/features/settings/components/settings-section"
import {
  APP_COPYRIGHT,
  APP_DESCRIPTION,
  APP_LICENSE,
  APP_NAME,
  APP_VERSION,
} from "@/lib/app-info"
import {
  DEVELOPMENT_DEPENDENCIES,
  PROJECT_LICENSE,
  RESOURCES,
  RUNTIME_DEPENDENCIES,
  type CreditEntry,
} from "@/lib/licenses/catalog"

function CreditTable({ entries }: { entries: readonly CreditEntry[] }) {
  return (
    <Table className="text-xs">
      <TableHeader>
        <TableRow>
          <TableHead className="h-8">Name</TableHead>
          <TableHead className="h-8">Purpose</TableHead>
          <TableHead className="h-8">License</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.name}>
            <TableCell className="py-2 align-top font-medium whitespace-normal">
              {entry.name}
            </TableCell>
            <TableCell className="py-2 align-top whitespace-normal text-muted-foreground">
              {entry.purpose}
            </TableCell>
            <TableCell className="py-2 align-top whitespace-normal">
              {entry.license}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** About page with app version, project license, libraries, and resources. */
export function AboutPage() {
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-5 @xl/settings:p-6 @3xl/settings:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="cn-font-heading text-lg font-semibold">About</h1>
          <p className="text-sm text-muted-foreground">
            Kyra OS version, release notes, project license, bundled libraries,
            and resources.
          </p>
        </header>

        <div className="flex flex-col gap-4">
          <SettingsSection
            id="kyra-os"
            title={APP_NAME}
            description="Application details and project licensing."
          >
            <ItemGroup className="gap-2">
              <Item variant="muted" size="sm">
                <ItemMedia variant="icon">
                  <Info aria-hidden="true" />
                </ItemMedia>
                <ItemContent className="min-w-0">
                  <ItemTitle>{APP_NAME}</ItemTitle>
                  <ItemDescription>{APP_DESCRIPTION}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Badge variant="secondary">v{APP_VERSION}</Badge>
                </ItemActions>
              </Item>
              <Item variant="muted" size="sm">
                <ItemMedia variant="icon">
                  <Scale aria-hidden="true" />
                </ItemMedia>
                <ItemContent className="min-w-0">
                  <ItemTitle>{APP_LICENSE} License</ItemTitle>
                  <ItemDescription>{APP_COPYRIGHT}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Badge variant="outline">{APP_LICENSE}</Badge>
                </ItemActions>
              </Item>
            </ItemGroup>
          </SettingsSection>

          <ReleaseNotesSection />

          <SettingsSection
            id="licenses"
            title="Licenses & credits"
            description="Expand a section for license details, direct library credits, or bundled resources."
          >
            <Accordion>
              <AccordionItem value="project-license">
                <AccordionTrigger>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span>Project license</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {PROJECT_LICENSE.summary}
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="flex flex-col gap-3 pt-1">
                    <p className="text-xs text-muted-foreground">
                      {PROJECT_LICENSE.copyright}
                    </p>
                    <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-3 font-mono text-xs whitespace-pre-wrap">
                      {PROJECT_LICENSE.text}
                    </pre>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="runtime-libraries">
                <AccordionTrigger>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span>Runtime libraries</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {RUNTIME_DEPENDENCIES.length} direct dependencies included
                      in the app bundle. Transitive packages remain under their
                      own licenses.
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="pt-1">
                    <CreditTable entries={RUNTIME_DEPENDENCIES} />
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="development-libraries">
                <AccordionTrigger>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span>Development libraries</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {DEVELOPMENT_DEPENDENCIES.length} direct dependencies used
                      for tooling, linting, and tests.
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="pt-1">
                    <CreditTable entries={DEVELOPMENT_DEPENDENCIES} />
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="resources">
                <AccordionTrigger>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span>Resources</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {RESOURCES.length} bundled wallpapers, branding assets,
                      and music tracks.
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="pt-1">
                    <CreditTable entries={RESOURCES} />
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </SettingsSection>
        </div>
      </div>
    </ScrollArea>
  )
}
