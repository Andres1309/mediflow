# MediFlow API

Backend serverless de MediFlow, desarrollado con TypeScript, Node.js 22 y AWS Serverless Application Model (AWS SAM).

Este servicio administra los casos de atención, permite consultar su información e historial, registra valoraciones y actividades de seguimiento, y se integra con Amazon Bedrock para generar análisis informativos mediante Amazon Nova Lite.

## Arquitectura

El backend utiliza los siguientes servicios:

| Servicio | Función |
|---|---|
| AWS Lambda | Ejecuta la lógica de negocio mediante la función `CasesFunction`. |
| Amazon API Gateway | Expone los endpoints REST. |
| Amazon DynamoDB | Almacena los casos en la tabla `mediflow-cases`. |
| Amazon Bedrock | Genera análisis informativos mediante Amazon Nova Lite. |
| AWS SAM | Define y despliega los recursos serverless. |
| Amazon CloudWatch | Permite consultar los registros de ejecución de Lambda. |

### Flujo de procesamiento

```text
Frontend Angular
       |
       v
Amazon API Gateway
       |
       v
AWS Lambda
CasesFunction
       |
       +--------------------+
       |                    |
       v                    v
Amazon DynamoDB       Amazon Bedrock
mediflow-cases        Nova Lite
       |                    |
       +---------+----------+
                 |
                 v
          Respuesta API
```

## Tecnologías

- Node.js 22.
- TypeScript.
- AWS Lambda.
- AWS SAM.
- Amazon API Gateway.
- Amazon DynamoDB.
- Amazon Bedrock.
- AWS SDK for JavaScript v3.
- Jest.
- esbuild.

## Estructura del proyecto

```text
mediflow-api/
│
├── src/
│   ├── handlers/
│   │   ├── cases.ts
│   │   ├── get-all-items.mjs
│   │   ├── get-by-id.mjs
│   │   └── put-item.mjs
│   │
│   └── services/
│       └── bedrock-ai.service.ts
│
├── events/
├── __tests__/
│   └── unit/
│
├── template.yaml
├── samconfig.toml
├── package.json
├── tsconfig.json
└── README.md
```

La entrada principal de la función desplegada es `src/handlers/cases.ts`.

Los archivos `get-all-items.mjs`, `get-by-id.mjs` y `put-item.mjs` corresponden a ejemplos heredados del proyecto inicial de AWS SAM; no son las funciones configuradas como endpoints principales en la plantilla actual.

## Endpoints REST

La API utiliza el stage `Prod`.

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/cases` | Crear un caso. |
| GET | `/cases` | Consultar casos. |
| GET | `/cases/{id}` | Consultar el detalle de un caso. |
| POST | `/cases/{id}/ai-analysis` | Solicitar análisis mediante IA. |
| POST | `/cases/{id}/nursing-review` | Iniciar la revisión de enfermería. |
| PUT | `/cases/{id}/assessment` | Guardar una valoración. |
| PUT | `/cases/{id}/medical-attention` | Iniciar la atención médica. |
| PUT | `/cases/{id}/medical-attention/completion` | Registrar la finalización de la atención. |
| GET | `/cases/{id}/history` | Consultar el historial del caso. |
| GET | `/dashboard/stats` | Consultar estadísticas del tablero. |

La URL base de la API desplegada se obtiene del output `ApiUrl` definido en `template.yaml`.

## Integración con Amazon Bedrock

MediFlow utiliza Amazon Bedrock para generar un análisis informativo a partir de la información reportada en cada caso.

La integración se implementa en:

```text
src/services/bedrock-ai.service.ts
```

Se utiliza el paquete:

```text
@aws-sdk/client-bedrock-runtime
```

Y el comando `ConverseCommand` para invocar el modelo.

### Modelo utilizado

```text
us.amazon.nova-lite-v1:0
```

### Información procesada

El servicio recibe información como:

- Motivo principal de consulta.
- Descripción de síntomas.
- Fecha o tiempo de inicio de los síntomas.
- Antecedentes de atención por el mismo motivo.
- Antecedentes médicos, cuando están disponibles.
- Medicamentos actuales, cuando están disponibles.
- Alergias conocidas, cuando están disponibles.

### Resultado del análisis

La respuesta se organiza en dos componentes principales:

**1. Resumen informativo**
- Síntomas reportados.
- Tiempo de evolución.
- Información relevante.
- Señales de alerta.
- Aspectos que requieren revisión profesional.

**2. Sugerencia orientativa de prioridad asistencial**

Los niveles definidos en el servicio son:

- `IMMEDIATE`
- `HIGH`
- `MODERATE`
- `LOW`
- `INSUFFICIENT_INFORMATION`

Estos niveles son sugerencias informativas generadas por IA. No representan una clasificación oficial de triaje ni sustituyen la evaluación de un profesional sanitario.

El servicio también valida que la respuesta recibida sea JSON y que contenga la estructura esperada.

## Requisitos previos

Para construir y desplegar el backend necesitas:

- Node.js 22.
- npm.
- AWS CLI.
- AWS SAM CLI.
- Docker, cuando se requiera para la ejecución local de funciones mediante SAM.
- Una cuenta de AWS con permisos para los servicios utilizados.
- Acceso al modelo de Amazon Bedrock en la región configurada.

## Instalación

Desde la carpeta del backend:

```bash
cd backend/mediflow-api
npm install
```

## Variables de entorno

La función utiliza las siguientes variables:

| Variable | Descripción |
|---|---|
| `CASES_TABLE` | Nombre de la tabla DynamoDB utilizada para almacenar los casos. |
| `DYNAMODB_ENDPOINT` | Endpoint opcional para conectarse a una instancia local de DynamoDB. |
| `BEDROCK_MODEL_ID` | Identificador del modelo de Amazon Bedrock. |

En el despliegue AWS SAM, las variables principales se configuran en `template.yaml`.

El identificador del modelo utilizado es:

```text
us.amazon.nova-lite-v1:0
```

Para la ejecución local se utiliza el archivo `env.local.json`:

```json
{
  "CasesFunction": {
    "CASES_TABLE": "mediflow-cases",
    "DYNAMODB_ENDPOINT": "http://host.docker.internal:8001"
  }
}
```

El endpoint local requiere que exista una instancia de DynamoDB accesible desde el entorno donde se ejecuta Lambda.

No publiques credenciales, claves de acceso ni secretos en archivos de configuración.

## Construcción del backend

Para construir el proyecto con AWS SAM:

```bash
sam build
```

Para verificar los tipos de TypeScript:

```bash
npm run typecheck
```

## Pruebas

Ejecutar las pruebas unitarias:

```bash
npm test
```

Las pruebas se encuentran en:

```text
__tests__/unit/
```

## Ejecución local de la API

Con las dependencias instaladas y los recursos locales configurados:

```bash
sam local start-api --env-vars env.local.json --port 3000
```

La API local estará disponible en:

```text
http://127.0.0.1:3000/
```

Por ejemplo, para consultar los casos:

```bash
curl "http://127.0.0.1:3000/cases?limit=100"
```

La ejecución local de la integración con Bedrock requiere credenciales AWS válidas, permisos para invocar el modelo y acceso a la región configurada.

## Despliegue en AWS

La configuración de despliegue se encuentra en:

```text
samconfig.toml
```

Parámetros principales:

- Stack de CloudFormation: `mediflow`.
- Región: `us-east-2`.
- Capacidad IAM: `CAPABILITY_IAM`.

Construir:

```bash
sam build
```

Desplegar:

```bash
sam deploy
```

La plantilla `template.yaml` define los recursos y permisos necesarios para la función Lambda, la API y DynamoDB.

El endpoint de API Gateway se publica como output `ApiUrl` del stack.

## Registros y monitoreo

La función Lambda utiliza registros en formato JSON.

Para consultar los registros mediante AWS SAM:

```bash
sam logs -n CasesFunction --stack-name mediflow --tail --region us-east-2
```

También puedes consultar los registros desde Amazon CloudWatch Logs en la consola de AWS.

## Consideraciones de seguridad y alcance

Este backend forma parte de un MVP demostrativo.

- Los datos utilizados en la demostración son ficticios.
- Los permisos de Lambda se definen mediante políticas IAM.
- La integración con Bedrock requiere permisos específicos de invocación del modelo.
- El análisis generado por IA es informativo y no constituye diagnóstico médico, prescripción ni decisión clínica.
- La sugerencia de prioridad no equivale a una clasificación oficial de triaje.
- Antes de utilizar el sistema en un entorno clínico real se requieren controles adicionales de seguridad, privacidad, autenticación, auditoría, validación y cumplimiento normativo.

---

**MediFlow API — Backend serverless para la gestión y seguimiento inteligente de casos.**