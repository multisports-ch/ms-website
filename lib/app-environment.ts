export type AppEnvironment = "development" | "staging" | "production";

export function getAppEnvironment(): AppEnvironment {
    const configuredEnvironment = process.env.APP_ENV?.trim().toLowerCase();

    if (configuredEnvironment) {
        switch (configuredEnvironment) {
            case "dev":
            case "development":
                return "development";
            case "preprod":
            case "staging":
                return "staging";
            case "prod":
            case "production":
                return "production";
            default:
                throw new Error(`Unsupported APP_ENV value: ${configuredEnvironment}`);
        }
    }

    switch (process.env.VERCEL_ENV?.trim().toLowerCase()) {
        case "production":
            return "production";
        case "preview":
            return "staging";
        case "development":
            return "development";
    }

    return process.env.NODE_ENV === "production" ? "production" : "development";
}

export function getImageKitUploadFolder(folder: string): string {
    const path = [process.env.IMAGEKIT_FOLDER_PREFIX, folder]
        .map((part) => part?.replace(/^\/+|\/+$/g, ""))
        .filter((part): part is string => Boolean(part))
        .join("/");

    return `/${path}`;
}
