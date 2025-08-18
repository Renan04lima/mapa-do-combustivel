/**
 * This is where you define your workflows.
 *
 * Workflows are a way to encode complex flows of steps
 * reusing your tools and with built-in observability
 * on the Deco project dashboard. They can also do much more!
 *
 * When exported, they will be available on the MCP server
 * via built-in tools for starting, resuming and cancelling
 * them.
 *
 * @see https://docs.deco.page/en/guides/building-workflows/
 */
import {
  createStepFromTool,
  createWorkflow,
} from "@deco/workers-runtime/mastra";
import { z } from "zod";
import { Env } from "./main";
import { createImportWeeklyPricesTool } from "./tools";

/**
 * Workflow básico funcional para setup do sistema
 * Usa apenas um step para evitar problemas de compatibilidade
 */
const createSetupWorkflow = (env: Env) => {
  return createWorkflow({
    id: "SETUP_SYSTEM",
    inputSchema: z.object({
      generateSample: z
        .boolean()
        .optional()
        .default(true)
        .describe("Gerar dados de exemplo"),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      message: z.string(),
      imported: z.number().optional(),
    }),
  })
    .then(createStepFromTool(createImportWeeklyPricesTool(env)))
    .commit();
};

export const workflows = [createSetupWorkflow];

// ========================================
// WORKFLOWS FUNCIONAIS IMPLEMENTADOS
// ========================================
//
// 1. SETUP_SYSTEM
//    - Input: {generateSample?: boolean}
//    - Output: {success: boolean, message: string}
//    - Função: Importa dados de exemplo para o sistema
//    - Uso: Execute uma vez para configurar dados iniciais
//
// ========================================
// TODAS AS TOOLS JÁ FUNCIONAIS
// ========================================
//
// Use as tools diretamente para máxima flexibilidade:
//
// 1. FETCH_GAS_STATIONS
//    - Busca postos por UF na API da ANP
//    - Input: {uf?: string, limit?: number}
//
// 2. GET_WEEKLY_FUEL_PRICES
//    - Consulta preços semanais salvos no banco
//    - Input: {fuelType: string, state?: string, limit?: number}
//
// 3. IMPORT_WEEKLY_PRICES
//    - Importa dados de exemplo para o banco
//    - Input: {generateSample?: boolean}
//
// 4. GET_FUEL_TRENDS
//    - Analisa tendências de preços por período
//    - Input: {fuelType: string, weeks?: number, state?: string}
//
// 5. FETCH_ANP_STATIONS (Versão real da ANP)
//    - Busca postos usando a API real da ANP
//    - Input: {uf?: string}
//
// 6. FETCH_GAS_STATIONS_TEST (Dados de teste)
//    - Retorna dados simulados para testes
//    - Input: {uf?: string}
//
// ========================================
// EXEMPLOS DE USO
// ========================================
//
// Workflow:
// SETUP_SYSTEM {"generateSample": true}
//
// Tools diretas:
// FETCH_GAS_STATIONS {"uf": "SP", "limit": 20}
// GET_WEEKLY_FUEL_PRICES {"fuelType": "gasolina", "state": "SP"}
// GET_FUEL_TRENDS {"fuelType": "etanol", "weeks": 4}
//
// ========================================
// WORKFLOWS AVANÇADOS (IMPLEMENTAÇÃO FUTURA)
// ========================================
//
// Quando os schemas estiverem alinhados:
//
// MULTI_STATE_ANALYSIS_WORKFLOW:
//   .foreach(estados)
//   -> .parallel([
//        FETCH_GAS_STATIONS(estado1),
//        FETCH_GAS_STATIONS(estado2),
//        ...
//      ])
//   -> .map(consolidar_resultados)
//   -> .branch(alertar_se_anomalias)
//
// PRICE_MONITORING_WORKFLOW:
//   .dowhile(continuar_monitorando)
//   -> GET_WEEKLY_FUEL_PRICES
//   -> .branch(preço_mudou_significativamente)
//   -> [true: notificar_usuarios, false: aguardar]
//
// HEALTH_CHECK_WORKFLOW:
//   .parallel([
//     testar_banco_dados,
//     testar_api_anp,
//     verificar_cache
//   ])
//   -> .map(consolidar_status)
//   -> reportar_saude_sistema
//
// DATA_SYNC_WORKFLOW:
//   .foreach(lista_ufs)
//   -> FETCH_GAS_STATIONS(uf)
//   -> .branch(novos_dados_encontrados)
//   -> [true: IMPORT_WEEKLY_PRICES, false: skip]
//   -> .dountil(todas_ufs_processadas)
//
// ========================================
// RECOMENDAÇÃO ATUAL
// ========================================
//
// Para operações complexas, combine as tools diretamente:
// 1. Use SETUP_SYSTEM uma vez para configurar
// 2. Use as tools individuais conforme necessário
// 3. Workflows mais complexos serão implementados quando
//    as incompatibilidades de schema forem resolvidas
//
// Consulte os arquivos de documentação para mais exemplos
