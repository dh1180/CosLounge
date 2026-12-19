import type { CosEvent } from "./types";

export function eventLocation(venue: string) {
  // KINTEX and BEXCO have multiple halls. Do not guess a building.
  if (/킨텍스|kintex/i.test(venue)) return { addressRegion: "경기도", addressLocality: "고양시 일산서구" };
  if (venue.includes("수원메쎄")) return { addressRegion: "경기도", addressLocality: "수원시 권선구", streetAddress: "세화로134번길 37" };
  if (venue.includes("벡스코")) return { addressRegion: "부산광역시", addressLocality: "해운대구" };
  if (/오스코|osco/i.test(venue)) return { addressRegion: "충청북도", addressLocality: "청주시" };
  return {};
}

export function eventPage(event: CosEvent, site: string) {
  const path = "/events/" + encodeURIComponent(event.id);
  const title = `${event.title} · ${event.startDate.slice(0, 4)}년 ${event.shortName} 일정`;
  const date = event.startDate.slice(0, 4) + "." + event.dateLabel;
  const description = `${date} ${event.venue}에서 열리는 ${event.title}의 일정과 장소를 확인하세요. 주최 측 예매 안내와 코스프레 팀코 모집, 작업자 찾기를 한곳에 모았어요.`;
  const location = eventLocation(event.venue);
  const schema = {
    "@context": "https://schema.org",
    "@type": "Event",
    "@id": site + path + "#event",
    url: site + path,
    name: event.title,
    description,
    startDate: event.startDate,
    endDate: event.endDate,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place", name: event.venue,
      address: { "@type": "PostalAddress", addressCountry: "KR", ...location },
    },
    organizer: { "@type": "Organization", name: event.organizer, url: event.officialUrl },
  };
  return { path, title, description, date, address: Object.values(location).join(" "), schema };
}
