/**
 * This is where you define your tools.
 *
 * Tools are the functions that will be available on your
 * MCP server. They can be called from any other Deco app
 * or from your front-end code via typed RPC. This is the
 * recommended way to build your Web App.
 *
 * @see https://docs.deco.page/en/guides/creating-tools/
 */
import { createPrivateTool, createTool } from "@deco/workers-runtime/mastra";
import { z } from "zod";
import type { Env } from "./main.ts";
import { todosTable, fuelPricesTable, gasStationsTable } from "./schema.ts";
import { getDb } from "./db.ts";
import { eq, and, desc, asc, sql } from "drizzle-orm";
import { createFetchGasStationsTestTool } from "./tools-test.ts";
import { createFetchANPStationsTool } from "./tools-anp-real.ts";

/**
 * `createPrivateTool` is a wrapper around `createTool` that
 * will call `env.DECO_CHAT_REQUEST_CONTEXT.ensureAuthenticated`
 * before executing the tool.
 *
 * It automatically returns a 401 error if valid user credentials
 * are not present in the request. You can also call it manually
 * to get the user object.
 */
export const createGetUserTool = (env: Env) =>
  createPrivateTool({
    id: "GET_USER",
    description: "Get the current logged in user",
    inputSchema: z.object({}),
    outputSchema: z.object({
      id: z.string(),
      name: z.string().nullable(),
      avatar: z.string().nullable(),
      email: z.string(),
    }),
    execute: async () => {
      const user = env.DECO_CHAT_REQUEST_CONTEXT.ensureAuthenticated();

      if (!user) {
        throw new Error("User not found");
      }

      return {
        id: user.id,
        name: user.user_metadata.full_name,
        avatar: user.user_metadata.avatar_url,
        email: user.email,
      };
    },
  });

/**
 * This tool is declared as public and can be executed by anyone
 * that has access to your MCP server.
 */
export const createListTodosTool = (env: Env) =>
  createTool({
    id: "LIST_TODOS",
    description: "List all todos",
    inputSchema: z.object({}),
    outputSchema: z.object({
      todos: z.array(
        z.object({
          id: z.number(),
          title: z.string().nullable(),
          completed: z.boolean(),
        })
      ),
    }),
    execute: async () => {
      const db = await getDb(env);
      const todos = await db.select().from(todosTable);
      return {
        todos: todos.map((todo) => ({
          ...todo,
          completed: todo.completed === 1,
        })),
      };
    },
  });

const TODO_GENERATION_SCHEMA = {
  type: "object",
  properties: {
    title: {
      type: "string",
      description: "The title of the todo",
    },
  },
  required: ["title"],
};

export const createGenerateTodoWithAITool = (env: Env) =>
  createPrivateTool({
    id: "GENERATE_TODO_WITH_AI",
    description: "Generate a todo with AI",
    inputSchema: z.object({}),
    outputSchema: z.object({
      todo: z.object({
        id: z.number(),
        title: z.string().nullable(),
        completed: z.boolean(),
      }),
    }),
    execute: async () => {
      const db = await getDb(env);
      const generatedTodo =
        await env.DECO_CHAT_WORKSPACE_API.AI_GENERATE_OBJECT({
          model: "openai:gpt-4.1-mini",
          messages: [
            {
              role: "user",
              content:
                "Generate a funny TODO title that i can add to my TODO list! Keep it short and sweet, a maximum of 10 words.",
            },
          ],
          temperature: 0.9,
          schema: TODO_GENERATION_SCHEMA,
        });

      const generatedTodoTitle = String(generatedTodo.object?.title);

      if (!generatedTodoTitle) {
        throw new Error("Failed to generate todo");
      }

      const todo = await db
        .insert(todosTable)
        .values({
          title: generatedTodoTitle,
          completed: 0,
        })
        .returning({ id: todosTable.id });

      return {
        todo: {
          id: todo[0].id,
          title: generatedTodoTitle,
          completed: false,
        },
      };
    },
  });

export const createToggleTodoTool = (env: Env) =>
  createPrivateTool({
    id: "TOGGLE_TODO",
    description: "Toggle a todo's completion status",
    inputSchema: z.object({
      id: z.number(),
    }),
    outputSchema: z.object({
      todo: z.object({
        id: z.number(),
        title: z.string().nullable(),
        completed: z.boolean(),
      }),
    }),
    execute: async ({ context }) => {
      const db = await getDb(env);

      // First get the current todo
      const currentTodo = await db
        .select()
        .from(todosTable)
        .where(eq(todosTable.id, context.id))
        .limit(1);

      if (currentTodo.length === 0) {
        throw new Error("Todo not found");
      }

      // Toggle the completed status
      const newCompletedStatus = currentTodo[0].completed === 1 ? 0 : 1;

      const updatedTodo = await db
        .update(todosTable)
        .set({ completed: newCompletedStatus })
        .where(eq(todosTable.id, context.id))
        .returning();

      return {
        todo: {
          id: updatedTodo[0].id,
          title: updatedTodo[0].title,
          completed: updatedTodo[0].completed === 1,
        },
      };
    },
  });

export const createDeleteTodoTool = (env: Env) =>
  createPrivateTool({
    id: "DELETE_TODO",
    description: "Delete a todo",
    inputSchema: z.object({
      id: z.number(),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      deletedId: z.number(),
    }),
    execute: async ({ context }) => {
      const db = await getDb(env);

      // First check if the todo exists
      const existingTodo = await db
        .select()
        .from(todosTable)
        .where(eq(todosTable.id, context.id))
        .limit(1);

      if (existingTodo.length === 0) {
        throw new Error("Todo not found");
      }

      // Delete the todo
      await db.delete(todosTable).where(eq(todosTable.id, context.id));

      return {
        success: true,
        deletedId: context.id,
      };
    },
  });

// =================== TOOLS PARA DADOS DE COMBUSTÍVEL ANP ===================

// Schemas de entrada e saída para as tools de combustível
const FuelPriceSchema = z.object({
  id: z.number().optional(),
  state: z.string(),
  city: z.string().nullable(),
  region: z.string().nullable(),
  fuelType: z.string(),
  averagePrice: z.number(),
  minPrice: z.number().nullable(),
  maxPrice: z.number().nullable(),
  weekStart: z.string(),
  weekEnd: z.string(),
  dataSource: z.string().nullable(),
  createdAt: z.string().nullable(),
  updatedAt: z.string().nullable(),
});

const GasStationSchema = z.object({
  id: z.number().optional(),
  cnpj: z.string(),
  name: z.string(),
  brand: z.string().optional(),
  address: z.string().optional(),
  city: z.string(),
  state: z.string(),
  zipCode: z.string().optional(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  phone: z.string().optional(),
  isActive: z.boolean().optional(),
  dataSource: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

/**
 * Tool para buscar dados de postos de combustível da API da ANP
 */
export const createFetchGasStationsTool = (env: Env) =>
  createTool({
    id: "FETCH_GAS_STATIONS",
    description:
      "Busca dados de postos de combustível da API da ANP por UF ou CNPJ",
    inputSchema: z.object({
      uf: z
        .string()
        .optional()
        .describe("Estado (UF) para buscar postos - ex: SP, RJ, MG"),
      cnpj: z
        .string()
        .optional()
        .describe("CNPJ específico do posto (em desenvolvimento)"),
      limit: z
        .number()
        .optional()
        .default(50)
        .describe("Limite de resultados para retornar"),
    }),
    outputSchema: z.object({
      gasStations: z.array(GasStationSchema),
      totalCount: z.number(),
      message: z.string(),
    }),
    execute: async ({ context }) => {
      try {
        const { uf, cnpj, limit = 100 } = context;
        const db = await getDb(env);

        if (!uf && !cnpj) {
          throw new Error("É necessário fornecer UF ou CNPJ para a consulta");
        }

        if (!uf) {
          throw new Error("UF é obrigatório para esta consulta");
        }

        const apiUrl = `https://revendedoresapi.anp.gov.br/v1/combustivel?uf=${uf.toUpperCase()}`;

        const response = await fetch(apiUrl, {
          headers: {
            Accept: "application/json",
            "User-Agent": "mapa-combustivel-app/1.0",
          },
        });

        if (!response.ok) {
          throw new Error(
            `Erro na API da ANP: ${response.status} - ${response.statusText}`
          );
        }

        const data = await response.json();

        // A API da ANP retorna { status, title, succeeded, data: [...] }
        const stations =
          data.succeeded && Array.isArray(data.data) ? data.data : [];

        // Salvar/atualizar dados no banco
        const savedStations = [];
        for (const station of stations.slice(0, limit)) {
          // Processar latitude/longitude (podem ser strings vazias)
          const lat =
            station.latitude && station.latitude.trim() !== ""
              ? parseFloat(station.latitude)
              : null;
          const lng =
            station.longitude && station.longitude.trim() !== ""
              ? parseFloat(station.longitude)
              : null;

          const stationData = {
            cnpj: station.cnpj || "",
            name: station.razaoSocial || "",
            brand: station.distribuidora || "",
            address:
              `${station.endereco || ""} ${station.complemento || ""}`.trim() +
              (station.bairro ? `, ${station.bairro}` : ""),
            city: station.municipio || "",
            state: station.uf || uf || "",
            zipCode: station.cep || "",
            latitude: lat,
            longitude: lng,
            phone: "", // Não disponível na API
            isActive: 1, // Assumir ativo se está na API
            dataSource: "ANP",
            updatedAt: new Date().toISOString(),
          };

          try {
            // Tenta inserir ou atualizar se já existe
            const existing = await db
              .select()
              .from(gasStationsTable)
              .where(eq(gasStationsTable.cnpj, stationData.cnpj))
              .limit(1);

            let savedStation;
            if (existing.length > 0) {
              await db
                .update(gasStationsTable)
                .set(stationData)
                .where(eq(gasStationsTable.cnpj, stationData.cnpj));
              savedStation = { ...stationData, id: existing[0].id };
            } else {
              const result = await db
                .insert(gasStationsTable)
                .values({
                  cnpj: stationData.cnpj,
                  name: stationData.name,
                  brand: stationData.brand,
                  address: stationData.address,
                  city: stationData.city,
                  state: stationData.state,
                  zipCode: stationData.zipCode,
                  latitude: stationData.latitude,
                  longitude: stationData.longitude,
                  phone: stationData.phone,
                  isActive: stationData.isActive,
                  dataSource: stationData.dataSource,
                  createdAt: stationData.updatedAt,
                  updatedAt: stationData.updatedAt,
                })
                .returning({ id: gasStationsTable.id });
              savedStation = { ...stationData, id: result[0].id };
            }

            // Converter para o formato esperado pelo schema
            savedStations.push({
              ...savedStation,
              brand: savedStation.brand || undefined,
              address: savedStation.address || undefined,
              zipCode: savedStation.zipCode || undefined,
              latitude: savedStation.latitude,
              longitude: savedStation.longitude,
              phone: savedStation.phone || undefined,
              isActive: savedStation.isActive === 1,
              dataSource: savedStation.dataSource || undefined,
              createdAt: undefined,
              updatedAt: savedStation.updatedAt || undefined,
            });
          } catch (dbError) {
            console.error(`Erro ao salvar posto ${stationData.cnpj}:`, dbError);
            // Adicionar mesmo com erro de DB para retornar dados da API
            savedStations.push({
              cnpj: stationData.cnpj,
              name: stationData.name,
              city: stationData.city,
              state: stationData.state,
              brand: stationData.brand || undefined,
              address: stationData.address || undefined,
              zipCode: stationData.zipCode || undefined,
              latitude: stationData.latitude,
              longitude: stationData.longitude,
              phone: undefined,
              isActive: true,
              dataSource: "ANP",
            });
          }
        }

        return {
          gasStations: savedStations,
          totalCount: savedStations.length,
          message: `Encontrados ${savedStations.length} postos de combustível`,
        };
      } catch (error) {
        console.error("Erro ao buscar postos:", error);
        const errorMessage =
          error instanceof Error ? error.message : "Erro desconhecido";
        return {
          gasStations: [],
          totalCount: 0,
          message: `Erro ao buscar dados: ${errorMessage}`,
        };
      }
    },
  });

/**
 * Tool para obter preços médios semanais de combustível por região
 * (Simulação baseada em dados reais da ANP - em produção conectaria com a API/planilhas reais)
 */
export const createGetWeeklyFuelPricesTool = (env: Env) =>
  createTool({
    id: "GET_WEEKLY_FUEL_PRICES",
    description:
      "Obtém preços médios semanais de combustível por estado, cidade e tipo",
    inputSchema: z.object({
      state: z.string().optional().describe("Estado (UF) - ex: SP, RJ, MG"),
      city: z.string().optional().describe("Cidade específica"),
      fuelType: z
        .string()
        .optional()
        .describe("Tipo de combustível - gasolina, etanol, diesel, gnv"),
      weekStart: z
        .string()
        .optional()
        .describe("Data de início da semana (YYYY-MM-DD)"),
      limit: z
        .number()
        .optional()
        .default(100)
        .describe("Limite de resultados"),
    }),
    outputSchema: z.object({
      fuelPrices: z.array(FuelPriceSchema),
      totalCount: z.number(),
      message: z.string(),
    }),
    execute: async ({ context }) => {
      const db = await getDb(env);
      const { state, city, fuelType, weekStart, limit = 100 } = context;

      try {
        const db = await getDb(env);
        const conditions = [];

        if (state) {
          conditions.push(eq(fuelPricesTable.state, state.toUpperCase()));
        }
        if (city) {
          conditions.push(eq(fuelPricesTable.city, city));
        }
        if (fuelType) {
          conditions.push(eq(fuelPricesTable.fuelType, fuelType.toLowerCase()));
        }
        if (weekStart) {
          conditions.push(eq(fuelPricesTable.weekStart, weekStart));
        }

        const whereClause =
          conditions.length > 0 ? and(...conditions) : undefined;

        const results = await db
          .select()
          .from(fuelPricesTable)
          .where(whereClause)
          .orderBy(desc(fuelPricesTable.weekStart))
          .limit(limit);

        return {
          fuelPrices: results.map((row) => ({
            ...row,
            id: row.id || undefined,
          })),
          totalCount: results.length,
          message: `Encontrados ${results.length} registros de preços`,
        };
      } catch (error) {
        console.error("Erro ao buscar preços:", error);
        return {
          fuelPrices: [],
          totalCount: 0,
          message: `Erro ao buscar preços: ${error instanceof Error ? error.message : String(error)}`,
        };
      }
    },
  });

/**
 * Tool para simular/importar dados de preços semanais
 * (Em produção, isso seria substituído por integração real com planilhas/API da ANP)
 */
export const createImportWeeklyPricesTool = (env: Env) =>
  createPrivateTool({
    id: "IMPORT_WEEKLY_PRICES",
    description: "Importa/simula dados de preços semanais de combustível",
    inputSchema: z.object({
      generateSample: z
        .boolean()
        .optional()
        .default(false)
        .describe("Gerar dados de exemplo"),
      weekStart: z
        .string()
        .optional()
        .describe("Semana para gerar dados (YYYY-MM-DD)"),
    }),
    outputSchema: z.object({
      imported: z.number(),
      message: z.string(),
    }),
    execute: async ({ context }) => {
      const db = await getDb(env);
      const { generateSample = false, weekStart } = context;

      if (!generateSample) {
        return {
          imported: 0,
          message:
            "Para importar dados reais, integre com a API/planilhas da ANP",
        };
      }

      try {
        // Dados de exemplo baseados em preços reais aproximados
        const states = [
          "SP",
          "RJ",
          "MG",
          "RS",
          "PR",
          "SC",
          "BA",
          "GO",
          "PE",
          "CE",
        ];
        const fuelTypes = ["gasolina", "etanol", "diesel", "gnv"];
        const weekStartDate =
          weekStart || new Date().toISOString().split("T")[0];
        const weekEndDate = new Date(
          new Date(weekStartDate).getTime() + 6 * 24 * 60 * 60 * 1000
        )
          .toISOString()
          .split("T")[0];

        const sampleData = [];

        for (const state of states) {
          for (const fuelType of fuelTypes) {
            // Preços base aproximados (em R$)
            const basePrices: Record<string, number> = {
              gasolina: 5.2 + (Math.random() * 0.8 - 0.4), // 4.80 a 6.00
              etanol: 3.5 + (Math.random() * 0.6 - 0.3), // 3.20 a 4.10
              diesel: 4.8 + (Math.random() * 0.5 - 0.25), // 4.55 a 5.30
              gnv: 2.2 + (Math.random() * 0.3 - 0.15), // 2.05 a 2.50
            };

            const averagePrice = basePrices[fuelType] || 5.0;
            const minPrice = averagePrice - Math.random() * 0.3;
            const maxPrice = averagePrice + Math.random() * 0.4;

            sampleData.push({
              state,
              region: getRegionByState(state),
              fuelType,
              averagePrice: parseFloat(averagePrice.toFixed(3)),
              minPrice: parseFloat(minPrice.toFixed(3)),
              maxPrice: parseFloat(maxPrice.toFixed(3)),
              weekStart: weekStartDate,
              weekEnd: weekEndDate,
              dataSource: "ANP_SAMPLE",
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          }
        }

        // Limpar dados existentes da semana (se houver)
        await db
          .delete(fuelPricesTable)
          .where(eq(fuelPricesTable.weekStart, weekStartDate));

        // Inserir novos dados - usando insert sem especificar ID para permitir auto-increment
        const inserted = await db
          .insert(fuelPricesTable)
          .values(
            sampleData.map((data) => ({
              state: data.state,
              city: null, // Não temos dados de cidade no sample
              region: data.region,
              fuelType: data.fuelType,
              averagePrice: data.averagePrice,
              minPrice: data.minPrice,
              maxPrice: data.maxPrice,
              weekStart: data.weekStart,
              weekEnd: data.weekEnd,
              dataSource: data.dataSource,
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            }))
          )
          .returning({ id: fuelPricesTable.id });

        return {
          imported: inserted.length,
          message: `Importados ${inserted.length} registros de preços para a semana de ${weekStartDate}`,
        };
      } catch (error) {
        console.error("Erro ao importar preços:", error);
        return {
          imported: 0,
          message: `Erro ao importar: ${error instanceof Error ? error.message : String(error)}`,
        };
      }
    },
  });

/**
 * Tool para obter tendências de preços de combustível
 */
export const createGetFuelTrendsTool = (env: Env) =>
  createTool({
    id: "GET_FUEL_TRENDS",
    description:
      "Analisa tendências de preços de combustível por período e região",
    inputSchema: z.object({
      fuelType: z.string().describe("Tipo de combustível"),
      region: z.string().optional().describe("Região ou estado"),
      weeks: z
        .number()
        .optional()
        .default(4)
        .describe("Número de semanas para análise"),
    }),
    outputSchema: z.object({
      trends: z.array(
        z.object({
          period: z.string(),
          averagePrice: z.number(),
          minPrice: z.number(),
          maxPrice: z.number(),
          priceChange: z.number().optional(),
          percentChange: z.number().optional(),
        })
      ),
      summary: z.object({
        overallTrend: z.string(), // "alta", "baixa", "estável"
        totalChange: z.number(),
        totalPercentChange: z.number(),
      }),
      message: z.string(),
    }),
    execute: async ({ context }) => {
      const db = await getDb(env);
      const { fuelType, region, weeks = 4 } = context;

      try {
        const conditions = [
          eq(fuelPricesTable.fuelType, fuelType.toLowerCase()),
        ];

        if (region) {
          conditions.push(eq(fuelPricesTable.state, region.toUpperCase()));
        }

        const results = await db
          .select()
          .from(fuelPricesTable)
          .where(and(...conditions))
          .orderBy(desc(fuelPricesTable.weekStart))
          .limit(weeks);

        if (results.length === 0) {
          return {
            trends: [],
            summary: {
              overallTrend: "sem dados",
              totalChange: 0,
              totalPercentChange: 0,
            },
            message: "Nenhum dado encontrado para análise de tendência",
          };
        }

        const trends = results.map((row, index) => {
          const prevRow = results[index + 1];
          let priceChange = 0;
          let percentChange = 0;

          if (prevRow) {
            priceChange = row.averagePrice - prevRow.averagePrice;
            percentChange = (priceChange / prevRow.averagePrice) * 100;
          }

          return {
            period: `${row.weekStart} a ${row.weekEnd}`,
            averagePrice: row.averagePrice,
            minPrice: row.minPrice || row.averagePrice,
            maxPrice: row.maxPrice || row.averagePrice,
            priceChange: parseFloat(priceChange.toFixed(3)),
            percentChange: parseFloat(percentChange.toFixed(2)),
          };
        });

        // Calcular tendência geral
        const firstPrice = results[results.length - 1]?.averagePrice || 0;
        const lastPrice = results[0]?.averagePrice || 0;
        const totalChange = lastPrice - firstPrice;
        const totalPercentChange =
          firstPrice > 0 ? (totalChange / firstPrice) * 100 : 0;

        let overallTrend = "estável";
        if (Math.abs(totalPercentChange) > 1) {
          overallTrend = totalPercentChange > 0 ? "alta" : "baixa";
        }

        return {
          trends: trends.reverse(), // Ordem cronológica
          summary: {
            overallTrend,
            totalChange: parseFloat(totalChange.toFixed(3)),
            totalPercentChange: parseFloat(totalPercentChange.toFixed(2)),
          },
          message: `Análise de tendência para ${fuelType} nas últimas ${weeks} semanas`,
        };
      } catch (error) {
        console.error("Erro ao analisar tendências:", error);
        return {
          trends: [],
          summary: {
            overallTrend: "erro",
            totalChange: 0,
            totalPercentChange: 0,
          },
          message: `Erro ao analisar tendências: ${error instanceof Error ? error.message : String(error)}`,
        };
      }
    },
  });

/**
 * Função auxiliar para mapear estados para regiões
 */
function getRegionByState(state: string): string {
  const regions: Record<string, string> = {
    // Norte
    AC: "Norte",
    AM: "Norte",
    AP: "Norte",
    PA: "Norte",
    RO: "Norte",
    RR: "Norte",
    TO: "Norte",
    // Nordeste
    AL: "Nordeste",
    BA: "Nordeste",
    CE: "Nordeste",
    MA: "Nordeste",
    PB: "Nordeste",
    PE: "Nordeste",
    PI: "Nordeste",
    RN: "Nordeste",
    SE: "Nordeste",
    // Centro-Oeste
    DF: "Centro-Oeste",
    GO: "Centro-Oeste",
    MT: "Centro-Oeste",
    MS: "Centro-Oeste",
    // Sudeste
    ES: "Sudeste",
    MG: "Sudeste",
    RJ: "Sudeste",
    SP: "Sudeste",
    // Sul
    PR: "Sul",
    RS: "Sul",
    SC: "Sul",
  };
  return regions[state] || "Indefinido";
}

export const tools = [
  createGetUserTool,
  createListTodosTool,
  createGenerateTodoWithAITool,
  createToggleTodoTool,
  createDeleteTodoTool,
  createFetchGasStationsTool,
  createGetWeeklyFuelPricesTool,
  createImportWeeklyPricesTool,
  createGetFuelTrendsTool,
  createFetchGasStationsTestTool,
  createFetchANPStationsTool,
];
