import { auth } from "@/lib/auth";
import { deleteImageKitFile } from "@/lib/imagekit-delete";
import { db } from "@/db";
import { contentBlocks } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

export async function PATCH(req: NextRequest) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, text, imageUrl, imageFileId, imageAlt, fileUrl, fileFileId } = await req.json();

    const existing = await db.select().from(contentBlocks).where(eq(contentBlocks.id, id)).limit(1);
    if (!existing[0]) {
        return NextResponse.json({ error: "Bloc introuvable." }, { status: 404 });
    }

    await db
        .update(contentBlocks)
        .set({
            ...(text !== undefined && { text }),
            ...(imageUrl !== undefined && { imageUrl }),
            ...(imageFileId !== undefined && { imageFileId }),
            ...(imageAlt !== undefined && { imageAlt }),
            ...(fileUrl !== undefined && { fileUrl }),
            ...(fileFileId !== undefined && { fileFileId }),
            updatedAt: new Date()
        })
        .where(eq(contentBlocks.id, id));

    // Delete replaced or removed ImageKit files only after the block points elsewhere
    if (imageFileId !== undefined && existing[0].imageFileId && imageFileId !== existing[0].imageFileId) {
        await deleteImageKitFile(existing[0].imageFileId);
    }
    if (fileFileId !== undefined && existing[0].fileFileId && fileFileId !== existing[0].fileFileId) {
        await deleteImageKitFile(existing[0].fileFileId);
    }

    revalidateTag("content-blocks", "default");
    return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await req.json();
    const existing = await db.select().from(contentBlocks).where(eq(contentBlocks.id, id)).limit(1);

    await db.delete(contentBlocks).where(eq(contentBlocks.id, id));
    await deleteImageKitFile(existing[0]?.imageFileId);
    await deleteImageKitFile(existing[0]?.fileFileId);

    revalidateTag("content-blocks", "default");
    return NextResponse.json({ success: true });
}
