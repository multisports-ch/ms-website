import { auth } from "@/lib/auth";
import { deleteImageKitFile } from "@/lib/imagekit-delete";
import { db } from "@/db";
import { news, newsImages } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

const MAX_IMAGES = 10;

function toImageRows(newsId: string, images: unknown) {
    if (!Array.isArray(images)) return [];
    return images
        .filter((img): img is { imageUrl: string; imageFileId?: string | null } => typeof img?.imageUrl === "string" && img.imageUrl !== "")
        .slice(0, MAX_IMAGES)
        .map((img, index) => ({
            newsId,
            imageUrl: img.imageUrl,
            imageFileId: img.imageFileId ?? null,
            order: index
        }));
}

export async function GET() {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const items = await db.query.news.findMany({
        with: { images: { orderBy: (i, { asc }) => [asc(i.order)] } },
        orderBy: (news, { asc }) => [asc(news.order)]
    });
    return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { title, body, newsDate, order, visible, images } = await req.json();

    const id = crypto.randomUUID();
    const insertNews = db
        .insert(news)
        .values({ id, title, body, newsDate: new Date(newsDate), order: order ?? 0, visible: visible ?? true })
        .returning();

    // News and its images are created together or not at all
    const imageRows = toImageRows(id, images);
    const [inserted] = imageRows.length > 0
        ? await db.batch([insertNews, db.insert(newsImages).values(imageRows)])
        : [await insertNews];
    const newsItem = inserted[0];

    revalidateTag("news", "default");
    return NextResponse.json(newsItem);
}

export async function PATCH(req: NextRequest) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, title, body, newsDate, order, visible, images } = await req.json();

    const updateNews = db
        .update(news)
        .set({
            ...(title !== undefined && { title }),
            ...(body !== undefined && { body }),
            ...(newsDate !== undefined && { newsDate: new Date(newsDate) }),
            ...(order !== undefined && { order }),
            ...(visible !== undefined && { visible })
        })
        .where(eq(news.id, id));

    if (!Array.isArray(images)) {
        await updateNews;
    } else {
        const existingImages = await db.select().from(newsImages).where(eq(newsImages.newsId, id));
        const imageRows = toImageRows(id, images);
        const clearImages = db.delete(newsImages).where(eq(newsImages.newsId, id));

        // Update the news and replace its images in one transaction
        if (imageRows.length > 0) {
            await db.batch([updateNews, clearImages, db.insert(newsImages).values(imageRows)]);
        } else {
            await db.batch([updateNews, clearImages]);
        }

        // Only then remove ImageKit files that are no longer used
        const retainedFileIds = new Set(imageRows.map((image) => image.imageFileId).filter(Boolean));
        await Promise.all(
            existingImages
                .filter((image) => !retainedFileIds.has(image.imageFileId))
                .map((image) => deleteImageKitFile(image.imageFileId))
        );
    }

    revalidateTag("news", "default");
    return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await req.json();
    const existingImages = await db.select().from(newsImages).where(eq(newsImages.newsId, id));
    await db.delete(news).where(eq(news.id, id));
    await Promise.all(existingImages.map((image) => deleteImageKitFile(image.imageFileId)));
    revalidateTag("news", "default");
    return NextResponse.json({ success: true });
}
