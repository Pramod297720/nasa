import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const router = express.Router();

// ESM-safe __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const routesPath = __dirname;

const routeFiles = fs.readdirSync(routesPath).filter(
    f => f.endsWith(".js") && f !== "route.js"
);


for (const file of routeFiles) {
    const fullPath = path.join(routesPath, file);
    const routeModule = await import(pathToFileURL(fullPath).href);

    const route = routeModule.default || routeModule.router;

    if (!route) {
        console.warn(`Skipping ${file}: no default export or router found`);
        continue;
    }

    // remove extension: category.js -> category
    const name = path.parse(file).name;


    const customRoutes = {
        'stockAdjustment': '/stock-adjustments',
        'dashboard': '/dashboard',
        'auth': '/auth',
        'upload': '/upload',
        'address': '/addresses',
        'vendorPayable': '/vendor-payables',
        'contactAdmin': '/contact-admin'
        // can also override defaults
        // add more exceptions her
    };

    const routePath = customRoutes[name] ?? (
        name.endsWith('y') && !/[aeiou]y$/.test(name)
            ? `/${name.slice(0, -1)}ies`
            : `/${name}s`
    );

    router.use(routePath, route);


    console.log(`Mounted ${file} at ${routePath}`);
}


export default router;
