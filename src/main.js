import { cgSDK } from './sdk/crazygames.js';
import { i18n } from './i18n/locales.js';
import { AudioSynth } from './core/AudioSynth.js';
import { InputManager } from './core/Input.js';
import { Engine } from './core/Engine.js';
import { PixelArtBank } from './render/PixelArtBank.js';
import { Renderer25D } from './render/Renderer25D.js';
import { MetaProgression } from './world/MetaProgression.js';
import { GameSession } from './world/GameSession.js';
import { OverlayUI } from './ui/OverlayUI.js';
import { DevTools } from './debug/DevTools.js';
import { MuteButton } from './ui/MuteButton.js';

async function bootstrap() {
    await cgSDK.init();
    i18n.setLocale(cgSDK.getLocale());

    const canvas = document.getElementById('game-canvas');
    const audio = new AudioSynth();
    const meta = new MetaProgression();
    const artBank = new PixelArtBank();
    const renderer = new Renderer25D(1280, 720, artBank);

    let session = null;

    const startRun = (targetLevel = null) => {
        if (!session) return;
        session.reset(targetLevel);
        cgSDK.gameplayStart();
    };

    new MuteButton(audio);

    new DevTools({
        getSession: () => session,
        meta,
        onRestart: () => startRun()
    });

    const input = new InputManager(
        canvas,
        () => {
            audio.unlock();
            if (session && !session.isOver) {
                cgSDK.gameplayStart();
            }
        },
        (logicalX, logicalY) => {
            return session ? session.handlePointerClick(logicalX, logicalY) : false;
        }
    );

    const overlay = new OverlayUI(meta, audio, (selectedLevel) => {
        startRun(selectedLevel);
    });

    session = new GameSession(meta, audio, renderer, input.isTouchDevice, (summary) => {
        overlay.showEndRun(summary);
    });

    const engine = new Engine(
        canvas,
        (dt) => session.update(dt, input),
        (ctx) => renderer.render(ctx, session)
    );

    engine.start();
}

bootstrap();