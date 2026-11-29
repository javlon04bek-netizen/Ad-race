export async function GET() {
  return new Response("OK");
}

export async function POST(req: Request) {
  const update = await req.json();
  const msg = update.message;

  if (msg?.text?.startsWith("/start")) {
    const text =
      "👋 Welcome to AD RACE!\n\n" +
      "🚀 Ready to promote your business and compete for the #1 spot?\n\n" +
      "📲 Tap the OPEN APP button below to launch AD RACE and start your journey!\n\n" +
      "🏆 Compete with others.\n" +
      "💰 Join live auctions.\n" +
      "🎯 Complete daily missions.\n" +
      "🔥 Climb the leaderboard.\n\n" +
      "Your race to the top starts now!";

    await fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: msg.chat.id,
        text,
        reply_markup: {
          inline_keyboard: [
            [{ text: "🚀 Open App", web_app: { url: "https://ad-race.vercel.app" } }],
          ],
        },
      }),
    });
  }
  return new Response("OK");
}
