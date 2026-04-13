const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const PRIVATE_DIR = path.join(ROOT_DIR, 'data', '.private');
const AUTH_FILE_PATH = path.join(PRIVATE_DIR, 'admin-auth.json');

const ensurePrivateDir = () => {
    if (!fs.existsSync(PRIVATE_DIR)) {
        fs.mkdirSync(PRIVATE_DIR, { recursive: true });
    }
};

const createPasswordHash = (password, saltHex = crypto.randomBytes(16).toString('hex')) => {
    const salt = Buffer.from(saltHex, 'hex');
    const hash = crypto.scryptSync(String(password || ''), salt, 64);
    return `scrypt$${saltHex}$${hash.toString('hex')}`;
};

const verifyPassword = (password, storedHash = '') => {
    const [algorithm, saltHex, hashHex] = String(storedHash || '').split('$');

    if (algorithm !== 'scrypt' || !saltHex || !hashHex) {
        return false;
    }

    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(String(password || ''), Buffer.from(saltHex, 'hex'), expected.length);

    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
};

const writeAuthState = (payload) => {
    ensurePrivateDir();
    const tempPath = `${AUTH_FILE_PATH}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tempPath, AUTH_FILE_PATH);
    return payload;
};

const normalizeAuthState = (payload, fallbackUsername, fallbackPassword) => {
    const username = String(payload?.username || fallbackUsername || 'admin').trim() || 'admin';
    const passwordHash = String(payload?.passwordHash || '').trim();

    if (passwordHash) {
        return {
            username,
            passwordHash,
            updatedAt: payload?.updatedAt || new Date().toISOString(),
        };
    }

    return {
        username,
        passwordHash: createPasswordHash(fallbackPassword || 'admin'),
        updatedAt: new Date().toISOString(),
    };
};

const ensureAdminAuthFile = (fallbackUsername, fallbackPassword) => {
    ensurePrivateDir();

    if (!fs.existsSync(AUTH_FILE_PATH)) {
        return writeAuthState(
            normalizeAuthState(null, fallbackUsername, fallbackPassword)
        );
    }

    try {
        const payload = JSON.parse(fs.readFileSync(AUTH_FILE_PATH, 'utf8'));
        const normalized = normalizeAuthState(payload, fallbackUsername, fallbackPassword);

        if (
            normalized.username !== payload?.username ||
            normalized.passwordHash !== payload?.passwordHash ||
            normalized.updatedAt !== payload?.updatedAt
        ) {
            return writeAuthState(normalized);
        }

        return normalized;
    } catch (error) {
        return writeAuthState(
            normalizeAuthState(null, fallbackUsername, fallbackPassword)
        );
    }
};

const readAdminAuth = (fallbackUsername, fallbackPassword) => ensureAdminAuthFile(fallbackUsername, fallbackPassword);

const verifyAdminCredentials = (username, password, fallbackUsername, fallbackPassword) => {
    const auth = readAdminAuth(fallbackUsername, fallbackPassword);

    if (String(username || '').trim() !== auth.username) {
        return false;
    }

    return verifyPassword(password, auth.passwordHash);
};

const updateAdminPassword = (nextPassword, fallbackUsername, fallbackPassword) => {
    const current = readAdminAuth(fallbackUsername, fallbackPassword);
    const normalized = {
        username: current.username,
        passwordHash: createPasswordHash(nextPassword),
        updatedAt: new Date().toISOString(),
    };

    return writeAuthState(normalized);
};

module.exports = {
    AUTH_FILE_PATH,
    ensureAdminAuthFile,
    readAdminAuth,
    verifyAdminCredentials,
    updateAdminPassword,
};
