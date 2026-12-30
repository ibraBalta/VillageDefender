export function moveWithWallCollision(entity, dx, dy, radius, wall, blockAtGate = false) {
    const left = wall.x - wall.halfThickness;
    const right = wall.x + wall.halfThickness;
    const gateTop = wall.gateTopY + 6;
    const gateBottom = wall.gateBottomY - 6;

    const boxes = blockAtGate
        ? [{ minX: left, maxX: right, minY: -50, maxY: 800 }]
        : [
            { minX: left, maxX: right, minY: -50, maxY: gateTop },
            { minX: left, maxX: right, minY: gateBottom, maxY: 800 }
        ];

    entity.x += dx;
    for (const box of boxes) {
        if (entity.y + radius > box.minY && entity.y - radius < box.maxY) {
            if (entity.x + radius > box.minX && entity.x - radius < box.maxX) {
                if (dx > 0) {
                    entity.x = box.minX - radius;
                } else if (dx < 0) {
                    entity.x = box.maxX + radius;
                } else {
                    const distLeft = Math.abs(entity.x - box.minX);
                    const distRight = Math.abs(entity.x - box.maxX);
                    entity.x = distLeft < distRight ? box.minX - radius : box.maxX + radius;
                }
            }
        }
    }

    entity.y += dy;
    for (const box of boxes) {
        if (entity.x + radius > box.minX && entity.x - radius < box.maxX) {
            if (entity.y + radius > box.minY && entity.y - radius < box.maxY) {
                if (dy > 0) {
                    entity.y = box.minY - radius;
                } else if (dy < 0) {
                    entity.y = box.maxY + radius;
                } else {
                    const distTop = Math.abs(entity.y - box.minY);
                    const distBottom = Math.abs(entity.y - box.maxY);
                    entity.y = distTop < distBottom ? box.minY - radius : box.maxY + radius;
                }
            }
        }
    }
}

export function hasLineOfSightAcrossWall(x1, y1, x2, y2, wall) {
    const wx = wall.x;
    if ((x1 <= wx && x2 <= wx) || (x1 >= wx && x2 >= wx)) {
        return true;
    }

    const t = (wx - x1) / (x2 - x1);
    const crossY = y1 + (y2 - y1) * t;
    return crossY > wall.gateTopY + 8 && crossY < wall.gateBottomY - 8;
}

function getEntityMass(entity) {
    if (entity.isBoss || entity.type === 'boss' || entity.type === 'eclipse_general') return 12;
    if (entity.type === 'brute' || (entity.type === 'obsidian_golem' && !entity.isMini)) return 2.5;
    if (entity.isMini) return 0.8;
    return 1;
}

export function resolveUnitCollisions(session) {
    const { enemies, soldiers, king, wall } = session;
    const iterations = 2;

    for (let iter = 0; iter < iterations; iter++) {
        // 1. Ennemis entre eux
        for (let i = 0; i < enemies.length; i++) {
            const a = enemies[i];
            const massA = getEntityMass(a);

            for (let j = i + 1; j < enemies.length; j++) {
                const b = enemies[j];
                const massB = getEntityMass(b);

                let dx = b.x - a.x;
                let dy = b.y - a.y;
                let dist = Math.hypot(dx, dy);
                const minDist = (a.radius + b.radius) * 0.94;

                if (dist < minDist) {
                    if (dist < 0.001) {
                        dx = 0.2;
                        dy = ((i + j) % 2 === 0 ? 1 : -1) * 0.8;
                        dist = Math.hypot(dx, dy);
                    }

                    const overlap = (minDist - dist) * 0.75;
                    const nx = dx / dist;
                    const ny = dy / dist;
                    const totalMass = massA + massB;

                    moveWithWallCollision(a, -nx * overlap * (massB / totalMass), -ny * overlap * (massB / totalMass), a.radius, wall, true);
                    moveWithWallCollision(b, nx * overlap * (massA / totalMass), ny * overlap * (massA / totalMass), b.radius, wall, true);
                }
            }
        }

        // 2. Soldats entre eux
        for (let i = 0; i < soldiers.length; i++) {
            const a = soldiers[i];
            for (let j = i + 1; j < soldiers.length; j++) {
                const b = soldiers[j];
                let dx = b.x - a.x;
                let dy = b.y - a.y;
                let dist = Math.hypot(dx, dy);
                const minDist = (a.radius + b.radius) * 0.95;

                if (dist < minDist) {
                    if (dist < 0.001) {
                        dx = 0.2;
                        dy = ((i + j) % 2 === 0 ? 1 : -1) * 0.8;
                        dist = Math.hypot(dx, dy);
                    }

                    const overlap = (minDist - dist) * 0.5;
                    const nx = dx / dist;
                    const ny = dy / dist;

                    moveWithWallCollision(a, -nx * overlap, -ny * overlap, a.radius, wall, false);
                    moveWithWallCollision(b, nx * overlap, ny * overlap, b.radius, wall, false);
                }
            }
        }

        // 3. Ennemis face aux soldats et au Roi
        for (const e of enemies) {
            const massE = getEntityMass(e);

            for (const s of soldiers) {
                const dx = s.x - e.x;
                const dy = s.y - e.y;
                const dist = Math.hypot(dx, dy);
                const minDist = (e.radius + s.radius) * 0.88;

                if (dist < minDist && dist > 0.001) {
                    const overlap = (minDist - dist) * 0.65;
                    const nx = dx / dist;
                    const ny = dy / dist;
                    const totalMass = massE + 1.2;

                    moveWithWallCollision(e, -nx * overlap * (1.2 / totalMass), -ny * overlap * (1.2 / totalMass), e.radius, wall, true);
                    moveWithWallCollision(s, nx * overlap * (massE / totalMass), ny * overlap * (massE / totalMass), s.radius, wall, false);
                }
            }

            const kdx = e.x - king.x;
            const kdy = e.y - king.y;
            const kdist = Math.hypot(kdx, kdy);
            const kMinDist = (e.radius + king.radius) * 0.88;

            if (kdist < kMinDist && kdist > 0.001) {
                const overlap = (kMinDist - kdist) * 0.75;
                const nx = kdx / kdist;
                const ny = kdy / kdist;
                moveWithWallCollision(e, nx * overlap, ny * overlap, e.radius, wall, true);
            }
        }
    }

    for (const e of enemies) {
        e.x = Math.min(1265, e.x);
        e.y = Math.max(96, Math.min(682, e.y));
    }
    for (const s of soldiers) {
        s.x = Math.max(40, Math.min(1240, s.x));
        s.y = Math.max(96, Math.min(682, s.y));
    }
}