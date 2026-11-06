
const fs = require('fs');
const path = require('path');

const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getMessaging: getFirebaseMessaging } = require('firebase-admin/messaging');

const EXPECTED_PROJECT_ID = process.env.FIREBASE_PROJECT_ID;

function resolveServiceAccountPath() {
    const fromEnv = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

    if (fromEnv) {
        return path.isAbsolute(fromEnv)
            ? fromEnv
            : path.resolve(process.cwd(), fromEnv);
    }

    const root = process.cwd();

    const files = fs.readdirSync(root).filter(
        name => name.includes('firebase-adminsdk') && name.endsWith('.json')
    );

    const matching = files.filter(
        name => name.startsWith(EXPECTED_PROJECT_ID)
    );

    if (matching.length > 0) {
        return path.resolve(root, matching[0]);
    }

    if (files.length === 1) {
        return path.resolve(root, files[0]);
    }

    return null;
}

function loadServiceAccount() {
    const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

    if (inlineJson) {
        return JSON.parse(inlineJson);
    }

    const credPath = resolveServiceAccountPath();

    if (!credPath || !fs.existsSync(credPath)) {
        throw new Error(
            `Không tìm thấy Firebase Service Account: ${credPath || 'chưa cấu hình'}`
        );
    }

    const serviceAccount = JSON.parse(
        fs.readFileSync(credPath, 'utf8')
    );

    if (serviceAccount.project_id !== EXPECTED_PROJECT_ID) {
        throw new Error(
            `Sai Firebase Project ID. File JSON thuộc ${serviceAccount.project_id}, ` +
            `nhưng cấu hình là ${EXPECTED_PROJECT_ID}`
        );
    }

    return serviceAccount;
}

function initFirebaseAdmin() {
    const existingApp = getApps().find(
        app => app.options.projectId === EXPECTED_PROJECT_ID
    );

    if (existingApp) {
        return existingApp;
    }

    if (!EXPECTED_PROJECT_ID) {
        throw new Error('Thiếu FIREBASE_PROJECT_ID trong .env');
    }

    const serviceAccount = loadServiceAccount();

    const app = initializeApp({
        credential: cert(serviceAccount),
        projectId: EXPECTED_PROJECT_ID,
    });

    console.log(
        `Firebase Admin initialized (project: ${EXPECTED_PROJECT_ID})`
    );

    return app;
}

function getMessaging() {
    const app = initFirebaseAdmin();
    return getFirebaseMessaging(app);
}

module.exports = {
    initFirebaseAdmin,
    getMessaging,
};
