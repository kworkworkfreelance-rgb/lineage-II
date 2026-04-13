#!/usr/bin/env node
/**
 * Full server for Render - loads static-data.js and creates SQLite for admin panel
 * Works WITHOUT LFS files, uses static-data.js as source of truth
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'l2wiki.db');

// ==================== DATA LOADING ====================

const STATIC_DATA_PATH = path.join(__dirname, 'assets', 'js', 'static-data.js');

const loadStaticData = () => {
    try {
        let content = fs.readFileSync(STATIC_DATA_PATH, 'utf8');
        const startIdx = content.indexOf('{');
        let endIdx = content.lastIndexOf('}');
        let jsonStr = content.substring(startIdx, endIdx + 1);

        let data;
        try {
            data = JSON.parse(jsonStr);
        } catch (parseError) {
            console.log('⚠️ JSON invalid, trying to fix...');
            // Ищем правильную закрывающую скобку
            for (let i = jsonStr.length - 1; i >= 0; i--) {
                if (jsonStr[i] === '}') {
                    const candidate = jsonStr.substring(0, i + 1);
                    try {
                        data = JSON.parse(candidate);
                        console.log('✅ JSON fixed on the fly!');
                        // Сохраняем исправленный файл
                        const fixedContent = content.substring(0, startIdx) + candidate;
                        fs.writeFileSync(STATIC_DATA_PATH, fixedContent, 'utf8');
                        break;
                    } catch (e2) {
                        continue;
                    }
                }
            }
            if (!data) {
                console.error('❌ Cannot fix JSON automatically');
                return null;
            }
        }

        console.log(
            `✅ Loaded static-data.js: ${Object.keys(data.articles || {}).length} articles, ${Object.keys(data.sections || {}).length} sections`
        );
        return data;
    } catch (e) {
        console.error('❌ Failed to load static-data.js:', e.message);
        return null;
    }
};

// ==================== SQLITE SETUP ====================

const initDatabase = (db, database) => {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            // Create tables
            db.run(`
                CREATE TABLE IF NOT EXISTS site (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                )
            `);

            db.run(`
                CREATE TABLE IF NOT EXISTS sections (
                    id TEXT PRIMARY KEY,
                    data TEXT NOT NULL
                )
            `);

            db.run(`
                CREATE TABLE IF NOT EXISTS articles (
                    id TEXT PRIMARY KEY,
                    data TEXT NOT NULL
                )
            `);

            // Check if data exists
            db.get('SELECT COUNT(*) as count FROM articles', (err, row) => {
                if (err) {
                    return reject(err);
                }

                if (row.count === 0 && database) {
                    console.log(`📦 Initializing database with ${Object.keys(database.articles || {}).length} articles...`);

                    const stmt = db.prepare('INSERT OR REPLACE INTO articles (id, data) VALUES (?, ?)');
                    Object.entries(database.articles || {}).forEach(([id, article]) => {
                        stmt.run(id, JSON.stringify(article));
                    });
                    stmt.finalize();

                    const secStmt = db.prepare('INSERT OR REPLACE INTO sections (id, data) VALUES (?, ?)');
                    Object.entries(database.sections || {}).forEach(([id, section]) => {
                        secStmt.run(id, JSON.stringify(section));
                    });
                    secStmt.finalize();

                    if (database.site) {
                        Object.entries(database.site).forEach(([key, value]) => {
                            db.run('INSERT OR REPLACE INTO site (key, value) VALUES (?, ?)', key, JSON.stringify(value));
                        });
                    }

                    console.log('✅ Database initialized from static-data.js');
                }

                resolve();
            });
        });
    });
};

const readFromDatabase = (db) => {
    return new Promise((resolve, reject) => {
        const result = { site: {}, sections: {}, articles: {} };

        db.all('SELECT key, value FROM site', (err, rows) => {
            if (err) return reject(err);
            rows.forEach((row) => {
                result.site[row.key] = JSON.parse(row.value);
            });

            db.all('SELECT id, data FROM sections', (err, rows) => {
                if (err) return reject(err);
                rows.forEach((row) => {
                    result.sections[row.id] = JSON.parse(row.data);
                });

                db.all('SELECT id, data FROM articles', (err, rows) => {
                    if (err) return reject(err);
                    rows.forEach((row) => {
                        result.articles[row.id] = JSON.parse(row.data);
                    });

                    resolve(result);
                });
            });
        });
    });
};

// ==================== ADMIN AUTH ====================

const ADMIN_SESSIONS = new Map();
const DEFAULT_ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

const createAdminSession = (username) => {
    const token = crypto.randomBytes(32).toString('hex');
    ADMIN_SESSIONS.set(token, { username, createdAt: Date.now() });
    return token;
};

const getAdminSession = (req) => {
    const token = req.cookies?.admin_token || req.headers['x-admin-token'];
    return ADMIN_SESSIONS.get(token);
};

const requireAdmin = (req, res, next) => {
    if (!getAdminSession(req)) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }
    next();
};

// ==================== MIDDLEWARE ====================

app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname)));

// Simple cookie parser
app.use((req, res, next) => {
    req.cookies = {};
    const cookieHeader = req.headers.cookie;
    if (cookieHeader) {
        cookieHeader.split(';').forEach((cookie) => {
            const [name, ...rest] = cookie.split('=');
            if (name && rest.length) {
                req.cookies[name.trim()] = decodeURIComponent(rest.join('=').trim());
            }
        });
    }
    next();
});

// ==================== API ROUTES ====================

// Admin login
app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    if (username === DEFAULT_ADMIN_USERNAME && password === DEFAULT_ADMIN_PASSWORD) {
        const token = createAdminSession(username);
        res.setHeader('Set-Cookie', `admin_token=${token}; HttpOnly; Path=/; Max-Age=86400`);
        res.json({ ok: true, username });
    } else {
        res.status(401).json({ error: 'Неверный логин или пароль' });
    }
});

// Admin logout
app.post('/api/admin/logout', (req, res) => {
    const token = req.cookies?.admin_token;
    if (token) ADMIN_SESSIONS.delete(token);
    res.setHeader('Set-Cookie', 'admin_token=; HttpOnly; Path=/; Max-Age=0');
    res.json({ ok: true });
});

// Admin session check
app.get('/api/admin/session', (req, res) => {
    const session = getAdminSession(req);
    res.json({ ok: true, authenticated: !!session, username: session?.username });
});

// Database export
app.get('/api/database', async (req, res, next) => {
    try {
        const db = req.app.locals.db;
        const data = await readFromDatabase(db);
        res.json(data);
    } catch (e) {
        next(e);
    }
});

// Sections list
app.get('/api/sections', async (req, res, next) => {
    try {
        const db = req.app.locals.db;
        const data = await readFromDatabase(db);
        const sections = Object.values(data.sections || {}).sort((a, b) => (a.order || 0) - (b.order || 0));
        res.json(sections);
    } catch (e) {
        next(e);
    }
});

// Single section
app.get('/api/section/:id', async (req, res, next) => {
    try {
        const db = req.app.locals.db;
        const data = await readFromDatabase(db);
        const section = data.sections?.[req.params.id];
        if (!section) return res.status(404).json({ error: 'Section not found' });
        res.json(section);
    } catch (e) {
        next(e);
    }
});

// Update section
app.put('/api/section/:id', requireAdmin, async (req, res, next) => {
    try {
        const db = req.app.locals.db;
        const data = await readFromDatabase(db);
        const existing = data.sections?.[req.params.id] || {};
        const updated = { ...existing, ...req.body, id: req.params.id };

        db.run('INSERT OR REPLACE INTO sections (id, data) VALUES (?, ?)', req.params.id, JSON.stringify(updated));

        res.json(updated);
    } catch (e) {
        next(e);
    }
});

// Delete section
app.delete('/api/section/:id', requireAdmin, async (req, res, next) => {
    try {
        const db = req.app.locals.db;
        db.run('DELETE FROM sections WHERE id = ?', req.params.id);
        res.json({ ok: true });
    } catch (e) {
        next(e);
    }
});

// Single article
app.get('/api/article/:id', async (req, res, next) => {
    try {
        const db = req.app.locals.db;
        const data = await readFromDatabase(db);
        const article = data.articles?.[req.params.id];
        if (!article) return res.status(404).json({ error: 'Article not found' });
        res.json(article);
    } catch (e) {
        next(e);
    }
});

// Create/update article
app.put('/api/article/:id', requireAdmin, async (req, res, next) => {
    try {
        const db = req.app.locals.db;
        const data = await readFromDatabase(db);
        const existing = data.articles?.[req.params.id] || {};
        const updated = { ...existing, ...req.body, id: req.params.id };

        db.run('INSERT OR REPLACE INTO articles (id, data) VALUES (?, ?)', req.params.id, JSON.stringify(updated));

        res.json(updated);
    } catch (e) {
        next(e);
    }
});

// Delete article
app.delete('/api/article/:id', requireAdmin, async (req, res, next) => {
    try {
        const db = req.app.locals.db;
        db.run('DELETE FROM articles WHERE id = ?', req.params.id);
        res.json({ ok: true });
    } catch (e) {
        next(e);
    }
});

// Import database
app.post('/api/import', requireAdmin, async (req, res, next) => {
    try {
        const db = req.app.locals.db;
        const imported = req.body;

        db.serialize(() => {
            db.run('DELETE FROM articles');
            db.run('DELETE FROM sections');
            db.run('DELETE FROM site');

            const artStmt = db.prepare('INSERT INTO articles (id, data) VALUES (?, ?)');
            Object.entries(imported.articles || {}).forEach(([id, article]) => {
                artStmt.run(id, JSON.stringify(article));
            });
            artStmt.finalize();

            const secStmt = db.prepare('INSERT INTO sections (id, data) VALUES (?, ?)');
            Object.entries(imported.sections || {}).forEach(([id, section]) => {
                secStmt.run(id, JSON.stringify(section));
            });
            secStmt.finalize();
        });

        res.json({ ok: true, articles: Object.keys(imported.articles || {}).length });
    } catch (e) {
        next(e);
    }
});

// ==================== SERVE PAGES ====================

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ==================== START ====================

const start = async () => {
    console.log('🚀 Starting L2Wiki server...');

    // Load static data
    const staticData = loadStaticData();
    if (!staticData) {
        console.error('❌ Cannot start without static-data.js');
        process.exit(1);
    }

    // Open SQLite database
    const db = new sqlite3.Database(DB_PATH);
    app.locals.db = db;

    // Initialize database from static-data.js
    await initDatabase(db, staticData);

    console.log(`✅ Database ready: ${Object.keys(staticData.articles || {}).length} articles`);
    console.log(`🌐 Server running on http://localhost:${PORT}`);
    console.log(`🔐 Admin: POST /api/admin/login (user: ${DEFAULT_ADMIN_USERNAME}, pass: ${DEFAULT_ADMIN_PASSWORD})`);

    // Start listening
    app.listen(PORT);
};

start().catch((e) => {
    console.error('💥 Failed to start:', e);
    process.exit(1);
});
