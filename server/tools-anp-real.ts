/**
 * Versão corrigida da tool FETCH_GAS_STATIONS que funciona com a API real da ANP
 */
import { createTool } from "@deco/workers-runtime/mastra";
import { z } from "zod";
import type { Env } from "./main.ts";

// Schema simplificado baseado na resposta real da API da ANP
const ANPGasStationSchema = z.object({
  codigoSIMP: z.string().optional(),
  cnpj: z.string(),
  razaoSocial: z.string(),
  endereco: z.string().optional(),
  bairro: z.string().optional(),
  municipio: z.string(),
  uf: z.string(),
  cep: z.string().optional(),
  distribuidora: z.string().optional(),
  latitude: z.string().optional(), // API retorna como string vazia às vezes
  longitude: z.string().optional(), // API retorna como string vazia às vezes
  produtos: z
    .array(
      z.object({
        produto: z.string(),
        tancagem: z.number(),
        qtdeBicos: z.number(),
      })
    )
    .optional(),
});

const ProcessedGasStationSchema = z.object({
  cnpj: z.string(),
  name: z.string(),
  city: z.string(),
  state: z.string(),
  address: z.string().optional(),
  district: z.string().optional(),
  zipCode: z.string().optional(),
  brand: z.string().optional(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  products: z.array(z.string()).optional(),
});

/**
 * Tool corrigida para buscar postos da API real da ANP
 */
export const createFetchANPStationsTool = (env: Env) =>
  createTool({
    id: "FETCH_ANP_STATIONS",
    description: "Busca postos reais da API da ANP com formato correto",
    inputSchema: z.object({
      uf: z.string().describe("Estado (UF) - ex: SP, RJ, MG"),
      limit: z.number().optional().default(10).describe("Limite de resultados"),
    }),
    outputSchema: z.object({
      stations: z.array(ProcessedGasStationSchema),
      totalCount: z.number(),
      message: z.string(),
      rawDataSample: z.any().optional(), // Para debug
    }),
    execute: async ({ context }) => {
      const { uf, limit = 10 } = context;

      try {
        const apiUrl = `https://revendedoresapi.anp.gov.br/v1/combustivel?uf=${uf.toUpperCase()}`;

        console.log(`🔍 Buscando postos na API: ${apiUrl}`);

        const response = await fetch(apiUrl, {
          headers: {
            Accept: "application/json",
            "User-Agent": "mapa-combustivel-app/1.0",
          },
        });

        if (!response.ok) {
          throw new Error(
            `API Error: ${response.status} - ${response.statusText}`
          );
        }

        const data = await response.json();
        console.log("📦 Dados recebidos da API:", {
          status: data.status,
          succeeded: data.succeeded,
          dataLength: Array.isArray(data.data) ? data.data.length : "not array",
        });

        if (!data.succeeded || !Array.isArray(data.data)) {
          return {
            stations: [],
            totalCount: 0,
            message: `API ANP retornou erro ou dados inválidos`,
            rawDataSample: data,
          };
        }

        // Processar apenas os primeiros `limit` registros
        const stations = data.data.slice(0, limit);
        const processedStations = stations.map((station: any) => {
          // Processar coordenadas (podem ser strings vazias)
          const lat =
            station.latitude && station.latitude.trim() !== ""
              ? parseFloat(station.latitude)
              : null;
          const lng =
            station.longitude && station.longitude.trim() !== ""
              ? parseFloat(station.longitude)
              : null;

          // Extrair produtos
          const products = Array.isArray(station.produtos)
            ? station.produtos.map((p: any) => p.produto)
            : [];

          return {
            cnpj: station.cnpj,
            name: station.razaoSocial,
            city: station.municipio,
            state: station.uf,
            address: station.endereco || undefined,
            district: station.bairro || undefined,
            zipCode: station.cep || undefined,
            brand: station.distribuidora || undefined,
            latitude: lat,
            longitude: lng,
            products: products.length > 0 ? products : undefined,
          };
        });

        return {
          stations: processedStations,
          totalCount: processedStations.length,
          message: `✅ Encontrados ${processedStations.length} postos em ${uf} (total disponível: ${data.data.length})`,
          rawDataSample: stations[0], // Para debug
        };
      } catch (error) {
        console.error("❌ Erro ao buscar postos:", error);
        const errorMessage =
          error instanceof Error ? error.message : "Erro desconhecido";

        return {
          stations: [],
          totalCount: 0,
          message: `❌ Erro: ${errorMessage}`,
        };
      }
    },
  });
