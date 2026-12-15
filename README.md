# MediFlow

**Plataforma inteligente para la gestión y seguimiento de casos de atención en salud.**

[![Angular](https://img.shields.io/badge/Angular-21-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![AWS Lambda](https://img.shields.io/badge/AWS-Lambda-FF9900?logo=awslambda&logoColor=white)](https://aws.amazon.com/lambda/)
[![Amazon DynamoDB](https://img.shields.io/badge/AWS-DynamoDB-4053D6?logo=amazondynamodb&logoColor=white)](https://aws.amazon.com/dynamodb/)
[![Amazon Bedrock](https://img.shields.io/badge/AWS-Bedrock-232F3E?logo=amazonaws&logoColor=white)](https://aws.amazon.com/bedrock/)

## Demo en vivo

## Credenciales de acceso para la demostración

Para probar la aplicación desplegada, utiliza las siguientes credenciales de demostración:

| Campo | Valor |
|---|---|
| Correo electrónico | `enfermeria@mediflow.test` |
| Contraseña | `Mediflow2026!` |
| Perfil | Enfermería |

**Aplicación:** https://d1ywc7j8s0ubn4.cloudfront.net/

> Estas credenciales son exclusivamente para fines demostrativos. No corresponden a una cuenta institucional ni deben utilizarse en un entorno de producción.

## Descripción del proyecto

MediFlow es una aplicación web diseñada para apoyar la gestión de casos de atención en salud y facilitar el trabajo del personal de enfermería.

La plataforma centraliza la información de los casos, permite consultar su estado, registrar valoraciones y hacer seguimiento a las actividades de atención. Además, integra inteligencia artificial generativa mediante Amazon Bedrock para generar análisis informativos que sirven como apoyo durante la revisión de cada caso.

El proyecto utiliza una arquitectura serverless sobre AWS, con un frontend desarrollado en Angular y un backend basado en AWS Lambda, Amazon API Gateway y Amazon DynamoDB.

## Problema que busca resolver

La gestión de casos de atención en salud requiere consultar información, identificar situaciones que necesitan seguimiento y mantener un registro organizado de las actividades realizadas.

Cuando estos procesos se encuentran dispersos, el personal puede tener dificultades para consultar el contexto de cada caso y hacer seguimiento oportuno.

MediFlow propone centralizar esta información en una plataforma que facilite la consulta, el registro y el seguimiento de los casos, incorporando capacidades de inteligencia artificial generativa como apoyo informativo.

## Funcionalidades principales

- **Inicio de sesión:** acceso a la interfaz de la aplicación mediante el mecanismo de sesión implementado para la demostración.
- **Registro de pacientes:** formulario para registrar información de nuevos casos.
- **Tablero de enfermería:** visualización y consulta de los casos registrados.
- **Detalle del caso:** consulta de la información y el contexto de cada caso.
- **Valoración de enfermería:** registro de información relacionada con la valoración profesional.
- **Seguimiento de atención médica:** gestión de estados y registro de actividades de atención.
- **Historial del caso:** consulta de los eventos asociados al seguimiento.
- **Análisis con inteligencia artificial:** integración con Amazon Bedrock y el modelo Amazon Nova Lite para generar contenido informativo relacionado con el caso.

## Arquitectura y servicios AWS

La solución utiliza los siguientes servicios:

| Servicio | Responsabilidad |
|---|---|
| Amazon S3 | Almacenamiento de los archivos estáticos del frontend. |
| Amazon CloudFront | Distribución de la aplicación web mediante HTTPS. |
| Amazon API Gateway | Exposición de los endpoints REST del backend. |
| AWS Lambda | Ejecución de la lógica de negocio del backend. |
| Amazon DynamoDB | Almacenamiento de los casos y su información de seguimiento. |
| Amazon Bedrock | Integración de inteligencia artificial generativa mediante Amazon Nova Lite. |
| AWS SAM | Definición, construcción y despliegue de la infraestructura serverless. |

### Flujo de arquitectura

```text
                 USUARIO
                    |
                    v
          ANGULAR 21 - FRONTEND
                    |
                    v
          AMAZON CLOUDFRONT
                    |
                    v
             AMAZON S3
          Archivos de la aplicación

                    |
             Solicitudes REST
                    |
                    v
             API GATEWAY
                    |
                    v
              AWS LAMBDA
             CasesFunction
               /       \
              /         \
             v           v
       DYNAMODB       AMAZON BEDROCK
       mediflow-cases  Amazon Nova Lite
```

## Tecnologías utilizadas

**Frontend**
- Angular 21.
- TypeScript.
- HTML y SCSS.
- Angular Router.
- RxJS.

**Backend e infraestructura**
- AWS Lambda.
- Node.js 22.
- TypeScript.
- AWS SAM.
- Amazon API Gateway.
- Amazon DynamoDB.
- Amazon Bedrock.

## Ejecución local

### Requisitos

- Node.js.
- npm.
- AWS CLI.
- AWS SAM CLI.
- Credenciales AWS configuradas para las operaciones que requieran acceso a servicios de AWS.

### 1. Clonar el repositorio

```bash
git clone https://github.com/Andres1309/mediflow.git
cd mediflow
```

### 2. Instalar dependencias del frontend

```bash
npm install
```

### 3. Iniciar el frontend

```bash
npm start
```

Abrir en el navegador:

```text
http://localhost:4200/
```

### 4. Construir el frontend

```bash
npm run build
```

Los archivos generados se encuentran en:

```text
dist/mediflow/browser/
```

### 5. Backend

El código del backend y la definición de infraestructura AWS SAM se encuentran en:

```text
backend/mediflow-api/
```

Para construir el proyecto:

```bash
cd backend/mediflow-api
sam build
```

La ejecución local de la API requiere configurar las variables de entorno y los recursos necesarios para DynamoDB y Amazon Bedrock.

Consulta `backend/mediflow-api/README.md` para conocer los detalles del backend.

## Estructura del repositorio

```text
mediflow/
│
├── backend/
│   └── mediflow-api/
│       ├── src/
│       │   ├── handlers/
│       │   │   └── cases.ts
│       │   └── services/
│       │       └── bedrock-ai.service.ts
│       ├── events/
│       ├── __tests__/
│       ├── template.yaml
│       ├── samconfig.toml
│       └── README.md
│
├── public/
├── src/
│   └── app/
│       ├── core/
│       │   ├── config/
│       │   ├── guards/
│       │   ├── models/
│       │   └── services/
│       ├── features/
│       │   ├── login/
│       │   ├── home/
│       │   ├── nursing-dashboard/
│       │   ├── case-detail/
│       │   ├── patient-registration/
│       │   └── registration-confirmation/
│       └── shared/
│           └── components/
│
├── angular.json
├── package.json
└── README.md
```

## Consideraciones y alcance del MVP

MediFlow es un prototipo desarrollado con fines demostrativos.

- La información utilizada en la demostración es ficticia.
- El mecanismo de inicio de sesión implementado es una sesión de demostración del lado del cliente; no equivale a un sistema de autenticación empresarial.
- El contenido generado por inteligencia artificial es informativo y sirve como apoyo a la revisión del caso.
- Los resultados de IA no constituyen diagnósticos, prescripciones ni decisiones médicas.
- La valoración y las decisiones clínicas corresponden exclusivamente al personal de salud autorizado.

## Objetivo

Demostrar cómo una arquitectura serverless en AWS, combinada con inteligencia artificial generativa, puede apoyar la centralización de información y el seguimiento de casos en un entorno de atención en salud.

---

**MediFlow — Tecnología e inteligencia artificial al servicio del seguimiento de casos.**