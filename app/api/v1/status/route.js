import { getDatabaseStatus } from "@/lib/database";

// Recalcula a cada requisição (data/hora e conexões atuais).
export const dynamic = "force-dynamic";

export async function GET() {
  const updatedAt = new Date().toISOString();

  try {
    const database = await getDatabaseStatus();

    return Response.json({
      updated_at: updatedAt,
      dependencies: { database },
    });
  } catch (error) {
    console.error("Falha ao consultar o status do banco de dados:", error);

    return Response.json(
      {
        updated_at: updatedAt,
        dependencies: { database: { error: "Banco de dados indisponível" } },
      },
      { status: 503 },
    );
  }
}
