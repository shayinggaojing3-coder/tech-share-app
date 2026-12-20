import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSearch } from "../hooks/useSearch";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const API_URL = `${API_BASE_URL}/articles`;

export default function Home() {
  const [articles, setArticles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const { searchQuery, setSearchQuery, filteredArticles } = useSearch(articles);

  useEffect(() => {
    let ignore = false;

    async function fetchArticles() {
      try {
        setIsLoading(true);
        setError("");

        const res = await fetch(API_URL);
        if (!res.ok) {
          throw new Error(`記事の取得に失敗しました（HTTP ${res.status}）`);
        }

        const data = await res.json();
        if (!ignore) {
          setArticles(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "通信エラーが発生しました");
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    fetchArticles();

    return () => {
      ignore = true;
    };
  }, []);

  if (isLoading) {
    return <p className="text-gray-500">記事を読み込み中...</p>;
  }

  if (error) {
    return (
      <div className="rounded border border-red-200 bg-red-50 p-4 text-red-700">
        {error}（`json-server` が `http://localhost:3000` で起動しているか確認してください）
      </div>
    );
  }

  if (articles.length === 0) {
    return <p className="text-gray-500">記事一覧はここに表示します。</p>;
  }

  return (
    <section>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-gray-900">記事一覧</h1>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="タイトル・本文で検索..."
          aria-label="記事を検索"
          className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none sm:w-72"
        />
      </div>

      {filteredArticles.length === 0 ? (
        <p className="text-gray-500">記事が見つかりません</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredArticles.map((article) => {
            const bodyText = article.content ?? article.body ?? "";
            const excerpt =
              bodyText.length > 100 ? `${bodyText.slice(0, 100)}...` : bodyText;

            return (
              <Link
                key={article.id}
                to={`/articles/${article.id}`}
                className="block rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition hover:border-blue-400 hover:shadow-md"
              >
                <h2 className="text-xl font-bold text-gray-900">{article.title}</h2>

                <div className="mt-2 flex items-center gap-3 text-sm text-gray-500">
                  <span>{article.author}</span>
                  {article.createdAt && <span>{article.createdAt}</span>}
                </div>

                <p className="mt-4 whitespace-pre-line text-sm text-gray-700">
                  {excerpt}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}