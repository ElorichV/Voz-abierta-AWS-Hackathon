# Evidencia: AWS Agent Toolkit + skill `aws-amplify`

Fecha: 2026-12-08. Ejecutado en local (Windows, WSL-compatible). Sin llaves ni secretos.

## 1. Versiones de herramientas

```text
$ node -v
v24.20.0

$ npm -v
11.19.0

$ aws --version
aws-cli/2.43.3 Python/3.14.10 Windows/11 exe/AMD64
```

## 2. Identidad AWS (cuenta redactada)

```text
$ aws sts get-caller-identity --query "Account" --output text
5548382*****   (cuenta verificada, región us-east-1)

$ aws configure list
  access_key : ****************5WNC : shared-credentials-file
  secret_key : ****************A3Ot : shared-credentials-file
  region     : us-east-1           : config-file ~/.aws/config
```

## 3. Agent Toolkit disponible en AWS CLI

```text
$ aws agent-toolkit help
The Agent Toolkit for AWS gives AI coding agents the tools, knowledge,
and guardrails they need to build, deploy, and manage applications on AWS.

Available Commands:
  add-skill, check-skill-updates, get-skill-file, get-skill-metadata,
  list-available-skills, list-installed-skills, remove-skill,
  search-skills, update-skill
```

## 4. Instalación de la skill `aws-amplify`

```text
$ aws agent-toolkit add-skill --skill-name aws-amplify
Installed aws-amplify (v3) to Universal (Codex, Devin, Gemini CLI,
OpenCode, Windsurf) -> C:\Users\Lenovo/.agents\skills
```

La skill quedó instalada en `~/.agents/skills/aws-amplify/` (SKILL.md + references/)
y fue utilizada como guía para decidir Amplify Gen 2 (`defineAuth`,
`defineData`, `defineStorage`, `npx ampx pipeline-deploy`) y los pasos de
hosting (`aws amplify create-app`, rol IAM `AmplifyBackendDeployFullAccess`,
`create-branch`, `start-job` / deploy manual).
