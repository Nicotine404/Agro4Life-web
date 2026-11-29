# Agro4Life-Project
# Agro4Life

Plataforma de Metaanálisis Agronómico Inteligente y Comunidad Rural para la Agricultura Familiar en Santa Cruz, Bolivia.
Con licencia MIT

# Tabla de Contenidos

1. Descripción General
2. El Problema en el Campo Cruceño
3. La Solución Agro4Life
4. Características Principales
5. Arquitectura del Sistema (Híbrida Online / Offline)
6. Tecnologías Utilizadas
7. Instalación y Configuración Local
8. Alineación con los Criterios de Evaluación
9. Hoja de Ruta (Roadmap)
10. Licencia y Créditos

# Descripción General

Agro4Life es una plataforma web y aplicación progresiva (PWA) diseñada para democratizar el conocimiento agronómico en el departamento de Santa Cruz, Bolivia. La herramienta combina el poder del metaanálisis asistido por Inteligencia Artificial (IA Multimodal) con un foro comunitario inteligente y un módulo de operación 100% offline (AgroPocket), permitiendo a los pequeños y medianos productores acceder a recomendaciones técnicas verificadas sobre cultivos y ganado incluso en zonas rurales sin cobertura de internet.

# El Problema en el Campo Cruceño

En el departamento de Santa Cruz —motor agrícola e industrial de Bolivia— la **agricultura familiar representa el 92% de las unidades productivas**. Sin embargo, los productores enfrentan barreras críticas:

- **Dispersión y Complejidad de la Información**: El conocimiento técnico está fragmentado en boletines impresos, manuales extensos, audios o videos de capacitaciones que requieren horas para ser analizados.
- **Baja o Nula Conectividad Rural**: En gran parte de los lotes y comunidades productivas de municipios rurales, la señal de internet es inestable o inexistente.
- **Riesgo de Pérdida por Mal Diagnóstico**: Un error en la aplicación de tratamientos agrícolas o manejo sanitario puede afectar la producción de toda una campaña.

# La Solución Agro4Life

Agro4Life aborda esta problemática mediante un enfoque modular de tres pilares:

1. Metaanálisis Multimodal Inteligente (Online): Extrae y sintetiza de forma automática consejos, buenas prácticas y diagnósticos a partir de videos MP4, documentos PDF y grabaciones de audio técnico.
2. Foro Comunitario y Red de Consulta: Conecta a productores de la región con etiquetado automático por tipo de cultivo (soya, maíz, caña, ganado) y área geográfica.
3. Modo Campo / AgroPocket (Offline): Permite guardar las fichas de emergencia y resúmenes técnicos en la memoria local del dispositivo para consultarlos directamente en el lote sin requerir conexión a internet.

# Características Principales

| **Módulo**                       | **Función Principal**                                      | **Valor para el Productor**                        
| Metaanálisis IA                  | Procesamiento de archivos PDF, MP4 y audios técnicos       |Fichas de Acción Rápida.

| Asistente de Consulta            | Preguntas en lenguaje natural adaptadas al contexto local  | Respuestas directas respaldadas

| Validación Human-in-the-Loop     | Sello de revisión técnica por agrónomos expertos           | Elimina el riesgo de inconsistencias 

| AgroPocket (Offline)             | Almacenamiento e indexación local via PWA / IndexedDB      | Guías y diagnósticos sin internet

| Alertas Comunitarias             | Reporte geolocalizado de brotes y contingencias            | Previene la propagación de plagas 

# Arquitectura del Sistema (Híbrida Online / Offline)

Agro4Life separa de manera estratégica la capa comunitaria y de procesamiento pesado en la nube de la capa de consulta operativa en el lote:

**Capa Online (Foro + IA Nube)**:  
  - Foro comunitario y subida de archivos (PDF, MP4, Audio).
  - API de Gemini Multimodal para metaanálisis y RAG.
  - Base de datos PostgreSQL en Supabase.
**Sincronización de Fichas Validadas**:  
  - Descarga y empaquetado de guías en la PWA.
**Capa Offline (Modo Campo / AgroPocket)**:  
  - Progressive Web App con Caching Service Worker.
  - Almacenamiento local mediante IndexedDB / LocalStorage.
  - Consultas de emergencia sin requerir datos móviles o señal.

# Tecnologías Utilizadas

* **Frontend Interfaz**: React, Next.js, Tailwind CSS (Diseñado con componentes accesibles de alto contraste y área táctil adecuada).
* **Inteligencia Artificial**: Gemini API (Modelos Multimodales para procesamiento de texto, audio y video).
* **Base de Datos Backend**: Supabase (PostgreSQL), Next.js API Routes.
* **Control de Versiones y Despliegue**: Git, GitHub, Vercel.
* **Tecnología Offline / Edge**: Service Workers, Web Manifest (PWA), IndexedDB.

# Instalación y Configuración Local

Sigue estos pasos para ejecutar el proyecto localmente en tu entorno de desarrollo:

### Prerrequisitos

* Node.js v18.0.0 o superior
* npm o yarn
* Clave de API de Google Gemini (`GEMINI_API_KEY`)


### Pasos de Instalación

```
# 1. Clonar el repositorio
git clone
