import { useMemo, useState } from "react";

export function useSearch(items = []) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredArticles = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) {
      return items;
    }

    return items.filter((article) => {
      const title = (article.title ?? "").toLowerCase();
      const bodyText = (article.content ?? article.body ?? "").toLowerCase();
      return title.includes(normalizedQuery) || bodyText.includes(normalizedQuery);
    });
  }, [items, searchQuery]);

  return { searchQuery, setSearchQuery, filteredArticles };
}