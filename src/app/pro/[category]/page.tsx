import ProCategoryClient from "./ProCategoryClient";

type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<{
    event?: string | string[];
    all?: string | string[];
    tab?: string | string[];
  }>;
};

export default async function ProCategoryPage({ params, searchParams }: Props) {
  const [{ category }, { event, all, tab }] = await Promise.all([params, searchParams]);
  const eventFilter = typeof event === "string" && event.trim() ? event.trim() : "all";
  const allCategories = eventFilter !== "all" && all === "1";

  return (
    <ProCategoryClient
      requests={tab === "requests" && !allCategories}
      category={category}
      eventFilter={eventFilter}
      allCategories={allCategories}
    />
  );
}
