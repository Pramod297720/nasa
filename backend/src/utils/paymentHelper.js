
import { readFileSync } from "node:fs";
import forge from "node-forge";
import crypto from 'node:crypto';

import dotenv from 'dotenv'

dotenv.config() // loads .env



/**
 * Generate connectIPS token using Node-forge
 * Also saves private key as .pem in the same folder as .pfx (PFX_PATH)
 * @param {string} message - Transaction string
 * @returns {string} Base64 encoded signature (TOKEN)
 */
export function generateConnectIPSToken(message) {
    const pfxBuffer = readFileSync(process.env.PFX_PATH);
    const pfxAsn1 = forge.asn1.fromDer(forge.util.createBuffer(pfxBuffer));
    const p12 = forge.pkcs12.pkcs12FromAsn1(pfxAsn1, process.env.PFX_PASSWORD);

    const bags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag });
    const privateKey = bags[forge.pki.oids.pkcs8ShroudedKeyBag][0].key;

    // Sign using SHA256withRSA (PKCS#1 v1.5)
    const md = forge.md.sha256.create();
    md.update(message, 'utf8');
    const signature = privateKey.sign(md); // Node-forge does PKCS#1 v1.5 by default
    return forge.util.encode64(signature);
}

export function getConnectIPSBasicAuthentication() {
    const authHeader = 'Basic ' + Buffer.from(`${process.env.APPID}:${process.env.APP_PASSWORD}`).toString('base64');
    return authHeader;
}


export function generateUniqueTXNID() {
    // Generate a random string and limit to max 19 characters
    return crypto.randomBytes(16).toString('hex').slice(0, 19);
}

