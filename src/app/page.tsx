import { connection } from "next/server";
import HomeContent from "./HomeContent";

export default async function HomePage() {
  // The initial HTML includes date-sensitive event and recruitment links.
  await connection();
  return <HomeContent />;
}
