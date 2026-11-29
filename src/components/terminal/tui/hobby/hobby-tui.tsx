import { getHobbyEntries, HOBBIES } from "../../data";
import { HobbyDetail } from "./hobby-detail";
import { HobbyList } from "./hobby-list";
import { useHobbyTui } from "./use-hobby-tui";

const ENTRIES = getHobbyEntries(HOBBIES);

export function HobbyTui({ onExit }: { onExit: () => void }) {
  const { selectedIndex, expandedId, selectAt, closeDetail } = useHobbyTui(
    ENTRIES,
    onExit,
  );
  const expandedEntry = ENTRIES.find((entry) => entry.id === expandedId);

  if (expandedEntry) {
    return <HobbyDetail entry={expandedEntry} onBack={closeDetail} />;
  }

  return (
    <HobbyList
      entries={ENTRIES}
      selectedIndex={selectedIndex}
      onSelect={selectAt}
      onExit={onExit}
    />
  );
}
