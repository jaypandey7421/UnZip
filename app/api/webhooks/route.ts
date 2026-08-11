import { Webhook } from "svix";
import { headers } from "next/headers";
import { WebhookEvent } from "@clerk/nextjs/server";
import { db } from "../../../db/index";
import { users } from "../../../db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  const SIGNING_SECRET = process.env.CLERK_WEBHOOK_SIGNING_SECRET;

  if (!SIGNING_SECRET) {
    console.error("Missing CLERK_WEBHOOK_SIGNING_SECRET environment variable");
    return new Response(
      "Error: Missing CLERK_WEBHOOK_SIGNING_SECRET",
      { status: 500 }
    );
  }

  // Create a new Svix instance with the signing secret
  const wh = new Webhook(SIGNING_SECRET);

  // Retrieve verification headers
  const headerPayload = await headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");

  // Verify headers presence
  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response("Error: Missing svix headers", { status: 400 });
  }

  // Get raw request body
  const payload = await req.text();
  let evt: WebhookEvent;

  // Verify the payload using the Webhook secret and headers
  try {
    evt = wh.verify(payload, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    console.error("Error verifying webhook:", err);
    return new Response("Error: Verification failed", { status: 400 });
  }

  const eventType = evt.type;

  console.log(`Clerk webhook received. Event: ${eventType}, ID: ${evt.data.id}`);

  try {
    if (eventType === "user.created" || eventType === "user.updated") {
      const { id, first_name, last_name, image_url, username, email_addresses } = evt.data;

      // Extract the primary or first email address
      const primaryEmail = email_addresses?.[0]?.email_address;
      const email = primaryEmail || "";

      // Fallback username if none is set in Clerk (usernames are nullable in Clerk but required in our db schema)
      const fallbackUsername = username || email.split("@")[0] || `user_${id}`;

      const firstName = first_name || null;
      const lastName = last_name || null;
      const imageUrl = image_url || null;

      if (eventType === "user.created") {
        await db.insert(users).values({
          id: id!,
          username: fallbackUsername,
          email,
          firstName,
          lastName,
          imageUrl,
        }).onConflictDoUpdate({
          target: users.id,
          set: {
            username: fallbackUsername,
            email,
            firstName,
            lastName,
            imageUrl,
            updatedAt: new Date(),
          }
        });
        console.log(`User created and synced in DB: ${id}`);
      } else {
        await db.update(users).set({
          username: fallbackUsername,
          email,
          firstName,
          lastName,
          imageUrl,
          updatedAt: new Date(),
        }).where(eq(users.id, id!));
        console.log(`User updated and synced in DB: ${id}`);
      }
    } else if (eventType === "user.deleted") {
      const { id } = evt.data;
      if (id) {
        await db.delete(users).where(eq(users.id, id));
        console.log(`User deleted from DB: ${id}`);
      }
    }

    return new Response("Webhook processed successfully", { status: 200 });
  } catch (error) {
    console.error("Database operation failed during Clerk webhook processing:", error);
    return new Response("Database sync failed", { status: 500 });
  }
}
