// Cliente mínimo de la API REST de Gemini (solo texto), con fetch: sin dependencias extra.
// La clave viaja en un header, nunca en la URL, y nunca se incluye en los errores que lanza.

const URL_BASE_DE_GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models';
const MILISEGUNDOS_MAXIMOS_DE_ESPERA = 15_000;
const TOKENS_MAXIMOS_DE_RESPUESTA = 400; // Gaucho habla corto: es una llamada, no un ensayo.

/**
 * @param {{claveDeGemini: string, modeloDeGemini: string, fetchInyectado?: typeof fetch}} opciones
 * @returns {{generar: (pedido: {instruccionDeSistema: string, historial: {autor: string, texto: string}[], pedirJson?: boolean}) => Promise<string>}}
 */
export function crearClienteGemini({ claveDeGemini, modeloDeGemini, fetchInyectado = fetch }) {
  return {
    async generar({ instruccionDeSistema, historial, pedirJson = false }) {
      const cuerpo = {
        systemInstruction: { parts: [{ text: instruccionDeSistema }] },
        // Gemini nombra "user" a quien habla con el modelo y "model" al propio personaje.
        contents: historial.map(({ autor, texto }) => ({
          role: autor === 'gaucho' ? 'model' : 'user',
          parts: [{ text: texto }],
        })),
        generationConfig: {
          maxOutputTokens: pedirJson ? 800 : TOKENS_MAXIMOS_DE_RESPUESTA,
          ...(pedirJson ? { responseMimeType: 'application/json' } : {}),
        },
      };
      const respuesta = await fetchInyectado(`${URL_BASE_DE_GEMINI}/${encodeURIComponent(modeloDeGemini)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': claveDeGemini },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(MILISEGUNDOS_MAXIMOS_DE_ESPERA),
      });
      if (!respuesta.ok) {
        // Solo el código HTTP: el cuerpo del error no se reenvía.
        throw new Error(`Gemini respondió con estado ${respuesta.status}`);
      }
      const datos = await respuesta.json();
      const texto = datos?.candidates?.[0]?.content?.parts?.map((parte) => parte.text ?? '').join('').trim();
      if (!texto) throw new Error('Gemini respondió sin texto');
      return texto;
    },
  };
}
