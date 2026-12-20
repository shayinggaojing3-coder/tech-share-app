import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { useAuth } from "../contexts/AuthContext";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function Article() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchArticle() {
      setLoading(true);
      setError("");

      try {
        const res = await fetch(`${API_BASE_URL}/articles/${id}`, {
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(
            res.status === 404
              ? "記事が見つかりませんでした。"
              : `記事の取得に失敗しました（status: ${res.status}）。`
          );
        }

        const data = await res.json();
        setArticle(data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "記事の取得中にエラーが発生しました。");
        }
      } finally {
        setLoading(false);
      }
    }

    fetchArticle();
    return () => controller.abort();
  }, [id]);

  // db.json のスキーマ差を吸収できるよう、想定されるキー名を順に参照
  const authorName = article?.author ?? article?.authorName ?? "不明な投稿者";
  const createdAt = article?.createdAt ?? article?.date ?? "";
  const body = article?.content ?? article?.body ?? "";

 const isOwner = Boolean(
    isLoggedIn &&
      user?.name &&
      article &&
      authorName === user.name
  );

  async function handleDelete() {
    if (!article || deleting) return;
    if (!window.confirm("この記事を削除しますか？")) return;

    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/articles/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("削除に失敗しました。");
      }
      navigate("/");
    } catch (err) {
      setError(err.message || "削除中にエラーが発生しました。");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 text-gray-500">
        読み込み中...
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 space-y-4">
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </p>
        <Link
          to="/"
          className="inline-block text-sm font-medium text-blue-600 hover:underline"
        >
          ← 記事一覧に戻る
        </Link>
      </main>
    );
  }

  if (!article) {
    return null;
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6">
        <Link
          to="/"
          className="text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          ← 記事一覧に戻る
        </Link>
      </div>

      <article className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm md:p-8">
        <header className="border-b border-gray-200 pb-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">
              {article.title}
            </h1>

            {isOwner && (
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to={`/edit/${id}`}
                  className="rounded-lg border border-gray-300 px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  編集
                </Link>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="rounded-lg bg-red-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {deleting ? "削除中..." : "削除"}
                </button>
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
            <span>投稿者: {authorName}</span>
            {createdAt && <span>作成日: {createdAt}</span>}
          </div>
        </header>

        <section className="mt-6 space-y-4 leading-relaxed text-gray-800 [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-gray-900 [&_pre]:p-4 [&_pre]:text-gray-100 [&_code]:rounded [&_code]:bg-gray-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm [&_pre_code]:bg-transparent [&_pre_code]:p-0">
          <ReactMarkdown>{body}</ReactMarkdown>
        </section>
      </article>
    </main>
  );
}