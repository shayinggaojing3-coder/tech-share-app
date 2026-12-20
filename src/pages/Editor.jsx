import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { useAuth } from "../contexts/AuthContext";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

function formatToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function Editor() {
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loadingArticle, setLoadingArticle] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEditMode || !isLoggedIn) {
      setLoadingArticle(false);
      return;
    }

    const controller = new AbortController();

    async function fetchArticle() {
      setLoadingArticle(true);
      setError("");

      try {
        const res = await fetch(`${API_BASE_URL}/articles/${id}`, {
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(
            res.status === 404
              ? "編集対象の記事が見つかりませんでした。"
              : `記事の取得に失敗しました（status: ${res.status}）。`
          );
        }

        const data = await res.json();
        setTitle(data.title ?? "");
        setContent(data.content ?? data.body ?? "");
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "記事の読み込み中にエラーが発生しました。");
        }
      } finally {
        setLoadingArticle(false);
      }
    }

    fetchArticle();
    return () => controller.abort();
  }, [id, isEditMode, isLoggedIn]);

  // 未ログイン時はトップページへリダイレクト
  if (!isLoggedIn) {
    return <Navigate to="/" replace />;
  }

  const pageTitle = isEditMode ? "記事の編集" : "記事の新規作成";
  const submitLabel = isEditMode
    ? submitting
      ? "更新中..."
      : "更新する"
    : submitting
      ? "投稿中..."
      : "投稿する";

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle || !trimmedContent) {
      setError("タイトルと本文の両方を入力してください。");
      return;
    }

    setSubmitting(true);
    setError("");

    const url = isEditMode
      ? `${API_BASE_URL}/articles/${id}`
      : `${API_BASE_URL}/articles`;
    const method = isEditMode ? "PATCH" : "POST";

    const payload = isEditMode
      ? {
          title: trimmedTitle,
          content: trimmedContent,
        }
      : {
          title: trimmedTitle,
          content: trimmedContent,
          author: user?.name || "匿名ユーザー",
          createdAt: formatToday(),
        };

    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(
          isEditMode
            ? `更新に失敗しました（status: ${res.status}）。`
            : `投稿に失敗しました（status: ${res.status}）。`
        );
      }

      navigate(isEditMode ? `/articles/${id}` : "/");
    } catch (err) {
      setError(err.message || "保存中にエラーが発生しました。");
      setSubmitting(false);
    }
  }

  if (loadingArticle) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 text-gray-500">
        記事を読み込み中...
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6">
        <Link
          to={isEditMode ? `/articles/${id}` : "/"}
          className="text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          {isEditMode ? "← 記事詳細に戻る" : "← 記事一覧に戻る"}
        </Link>
      </div>

      <h1 className="mb-6 text-2xl font-bold text-gray-900">{pageTitle}</h1>

      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label
            htmlFor="article-title"
            className="mb-1.5 block text-sm font-medium text-gray-700"
          >
            タイトル
          </label>
          <input
            id="article-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例: React Hooks の整理メモ"
            className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-gray-900 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="flex flex-col">
            <label
              htmlFor="article-content"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              本文（Markdown）
            </label>
            <textarea
              id="article-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={16}
              placeholder={"## 概要\n\nここに本文を書いてください。"}
              className="w-full flex-1 rounded-lg border border-gray-300 bg-white p-3.5 font-mono text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-col">
            <span className="mb-1.5 block text-sm font-medium text-gray-700">
              プレビュー
            </span>
            <div className="min-h-[24rem] flex-1 rounded-lg border border-gray-200 bg-white p-4 leading-relaxed text-gray-800 [&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-gray-900 [&_pre]:p-3 [&_pre]:text-gray-100 [&_code]:rounded [&_code]:bg-gray-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm [&_pre_code]:bg-transparent [&_pre_code]:p-0">
              {content ? (
                <ReactMarkdown>{content}</ReactMarkdown>
              ) : (
                <p className="text-sm text-gray-400">
                  入力内容がここにリアルタイムで表示されます。
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Link
            to={isEditMode ? `/articles/${id}` : "/"}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            キャンセル
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </main>
  );
}