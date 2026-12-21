import TeamBoardClient from "./TeamBoardClient";

type Props = {
  searchParams: Promise<{
    event?: string | string[];
    open?: string | string[];
    q?: string | string[];
  }>;
};

export default async function TeamBoardPage({ searchParams }: Props) {
  const { event, open, q } = await searchParams;
  const initialEvent = typeof event === "string" && event.trim() ? event.trim() : "all";
  const initialOnlyOpen = open === "1";
  const initialQuery = typeof q === "string" ? q : "";

  return (
    <TeamBoardClient
      initialEvent={initialEvent}
      initialOnlyOpen={initialOnlyOpen}
      initialQuery={initialQuery}
    />
  );
}
