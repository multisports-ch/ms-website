"use client";

import { useRef, useState } from "react";

interface Props {
    currentUrl?: string | null;
    currentFileId?: string | null;
    onUpload: (url: string, fileId: string) => void;
    folder?: string;
    accept?: string;
}

export default function FileUploader({
    currentUrl,
    onUpload,
    folder = "/documents",
    accept = ".pdf,.doc,.docx"
}: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [localFileName, setLocalFileName] = useState<string | null>(
        currentUrl ? (currentUrl.split("/").pop() ?? null) : null
    );
    const [localUrl, setLocalUrl] = useState<string | null>(currentUrl ?? null);
    const [error, setError] = useState("");

    async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        setError("");

        // The previous file is deleted by the API only once the new one is saved,
        // so cancelling or a failed upload never leaves a broken link on the site.
        const reader = new FileReader();
        reader.onload = async () => {
            const base64 = (reader.result as string).split(",")[1];

            const res = await fetch("/api/imagekit/file-upload", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    base64,
                    fileName: file.name,
                    folder
                })
            });

            const data = await res.json().catch(() => ({}));
            setUploading(false);
            if (!res.ok || !data.url) {
                setError("Le téléversement a échoué. Le fichier est peut-être trop volumineux.");
                return;
            }
            setLocalFileName(file.name);
            setLocalUrl(data.url);
            onUpload(data.url, data.fileId);
        };
        reader.onerror = () => {
            setUploading(false);
            setError("Impossible de lire ce fichier.");
        };
        reader.readAsDataURL(file);
    }

    return (
        <div className="flex flex-col gap-2">
            {localUrl && (
                <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border rounded-lg text-sm text-gray-600">
                    <span>📄</span>
                    <span className="truncate flex-1">{localFileName ?? localUrl.split("/").pop()}</span>
                    <a
                        href={localUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-500 hover:underline shrink-0"
                    >
                        Voir
                    </a>
                </div>
            )}
            <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-sm rounded-lg disabled:opacity-50 transition-colors text-left"
            >
                {uploading ? "Téléversement..." : localUrl ? "Remplacer le fichier" : "Téléverser un fichier"}
            </button>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={handleFile} />
        </div>
    );
}
