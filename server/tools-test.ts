/**
 * Tool simplificada para teste da funcionalidade de busca de postos
 * Esta versão usa dados simulados para evitar problemas de validação
 */
import { createTool } from "@deco/workers-runtime/mastra";
import { z } from "zod";
import type { Env } from "./main.ts";

// Schema simplificado que funciona
const SimpleGasStationSchema = z.object({
  id: z.number(),
  cnpj: z.string(),
  name: z.string(),
  city: z.string(),
  state: z.string(),
  address: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  isActive: z.boolean(),
});

/**
 * Tool de teste para buscar postos com dados simulados
 */
export const createFetchGasStationsTestTool = (env: Env) =>
  createTool({
    id: "FETCH_GAS_STATIONS_TEST",
    description: "Testa a busca de postos com dados simulados",
    inputSchema: z.object({
      uf: z.string().optional().describe("Estado (UF) - ex: SP, RJ, MG"),
      limit: z.number().optional().default(10).describe("Limite de resultados"),
    }),
    outputSchema: z.object({
      gasStations: z.array(SimpleGasStationSchema),
      totalCount: z.number(),
      message: z.string(),
    }),
    execute: async ({ context }) => {
      const { uf, limit = 10 } = context;

      // Dados simulados para teste
      const sampleStations = [
        {
          id: 1,
          cnpj: "12.345.678/0001-90",
          name: "Posto Shell Centro",
          city: "São Paulo",
          state: "SP",
          address: "Rua Augusta, 123",
          latitude: -23.55052,
          longitude: -46.633309,
          isActive: true,
        },
        {
          id: 2,
          cnpj: "98.765.432/0001-12",
          name: "Posto Ipiranga Jardim",
          city: "Rio de Janeiro",
          state: "RJ",
          address: "Av. Copacabana, 456",
          latitude: -22.968111,
          longitude: -43.182365,
          isActive: true,
        },
        {
          id: 3,
          cnpj: "11.222.333/0001-44",
          name: "Posto BR Liberdade",
          city: "Belo Horizonte",
          state: "MG",
          address: "Rua da Bahia, 789",
          latitude: -19.919054,
          longitude: -43.938736,
          isActive: true,
        },
      ];

      // Filtrar por UF se fornecido
      let filteredStations = sampleStations;
      if (uf) {
        filteredStations = sampleStations.filter(
          (station) => station.state.toUpperCase() === uf.toUpperCase()
        );
      }

      // Aplicar limit
      const limitedStations = filteredStations.slice(0, limit);

      return {
        gasStations: limitedStations,
        totalCount: limitedStations.length,
        message: `Encontrados ${limitedStations.length} postos${uf ? ` no estado ${uf}` : ""} (dados de teste)`,
      };
    },
  });
