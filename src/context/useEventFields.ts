import { useState } from "react";
import type { CosEvent } from "@/lib/types";

export function useEventFields(events: CosEvent[], earliest = "") {
  const [eventId, setEventId] = useState("none");
  const [date, setDate] = useState("");
  const [region, setRegion] = useState("");
  const event = events.find(item => item.id === eventId);

  function selectEvent(id: string) {
    const next = events.find(item => item.id === id);
    if ((next?.id ?? "none") === eventId) return;
    setEventId(next?.id ?? "none");
    setDate(next ? (next.startDate < earliest ? earliest : next.startDate) : "");
    setRegion(next?.venue ?? "");
  }

  return { eventId, event, selectEvent, date, setDate, region, setRegion };
}
