# Angular Micro Frontend Architecture Setup

Below is a step-by-step guide and reference for the commands used to set up an Angular Micro Frontend architecture using Module Federation.

## 1. Create Angular Workspace

```bash
npx @angular/cli@22 new mfe --create-application=false --package-manager=npm
cd mfe
```

## 2. Generate Applications

```bash
# Shell Host Application
npx ng generate application shell --routing --style=scss --skip-tests

# Remote Applications
npx ng generate application product --routing --style=scss --skip-tests
npx ng generate application account --routing --style=scss --skip-tests
```

## 3. Install Federation Package

```bash
npm install @angular-architects/module-federation@22
```

## 4. Configure Module Federation

```bash
# Host Configuration
npx ng add @angular-architects/module-federation@22 --project shell --type host --port 4200 --stack module-federation-webpack

# Remote Configurations
npx ng add @angular-architects/module-federation@22 --project product --type remote --port 4201 --stack module-federation-webpack
npx ng add @angular-architects/module-federation@22 --project account --type remote --port 4202 --stack module-federation-webpack
```

## 5. Optional Shared Library

```bash
npx ng generate library shared-ui
npx ng build shared-ui
```

## 6. Start Applications

```bash
npm run run:all
```

