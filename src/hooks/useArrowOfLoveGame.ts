'use client';

import { useState, useEffect, useRef, useCallback, RefObject } from 'react';
import * as Tone from 'tone';

const GRAVITY = 0.15;

const levels = {
  1: { arrows: 5, targetBehavior: 'static' as const },
  2: { arrows: 4, targetBehavior: 'moving' as const },
  3: { arrows: 3, targetBehavior: 'disappearing' as const },
};

export type Level = keyof typeof levels;

export const useArrowOfLoveGame = (gameAreaRef: RefObject<HTMLDivElement>) => {
  const [isClient, setIsClient] = useState(false);
  const [angle, setAngle] = useState(45);
  const [power, setPower] = useState(50);
  const [level, setLevel] = useState<Level>(1);
  const [arrowsLeft, setArrowsLeft] = useState(levels[1].arrows);
  const [arrowState, setArrowState] = useState({ x: 0, y: 0, vx: 0, vy: 0, rotation: 0 });
  const [gameState, setGameState] = useState<'welcome' | 'ready' | 'firing' | 'hit' | 'game_over'>('welcome');
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [archerPos, setArcherPos] = useState({ x: 0, y: 0 });
  const [targetPos, setTargetPos] = useState({ x: 0, y: 0 });
  const [targetIsVisible, setTargetIsVisible] = useState(true);
  const [dialogContent, setDialogContent] = useState({ title: '', description: '', buttonText: '' });

  const animationFrameId = useRef<number>();
  const synth = useRef<Tone.Synth | null>(null);
  const baseTargetY = useRef(0);

  const noiseSynth = useRef<Tone.NoiseSynth | null>(null);
  const bgMusic = useRef<Tone.Sequence | null>(null);
  const bgSynth = useRef<Tone.PolySynth | null>(null);
  const finalWinSynth = useRef<Tone.Synth | null>(null);
  
  const mutableState = useRef({
    arrowState,
    targetPos,
    targetIsVisible,
    arrowsLeft,
    level,
    dimensions,
  });
  mutableState.current = { arrowState, targetPos, targetIsVisible, arrowsLeft, level, dimensions };

  const setupPositions = useCallback(() => {
    if (gameAreaRef.current) {
      const { width, height } = gameAreaRef.current.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setDimensions({ width, height });
        
        const groundHeight = height * 0.15;
        const archerSize = Math.min(width * 0.1, 80);
        const archerX = width * 0.1;
        const archerY = height - groundHeight - archerSize / 2;
        setArcherPos({ x: archerX, y: archerY });

        const targetSize = Math.min(width * 0.1, 80);
        const targetX = width * 0.85;
        const targetY = height - groundHeight - targetSize / 2;
        setTargetPos({ x: targetX, y: targetY });
        baseTargetY.current = targetY;
        
        setArrowState(prev => ({ ...prev, x: archerX, y: archerY - 5, vx: 0, vy: 0, rotation: 0 }));
      }
    }
  }, [gameAreaRef]);

  useEffect(() => {
    // This effect runs when the level changes, resetting the state for the new level.
    setArrowsLeft(levels[level].arrows);
    setTargetIsVisible(true);
    setAngle(45);
    setPower(50);
    if (archerPos.x > 0 && archerPos.y > 0) {
      setArrowState(prev => ({ ...prev, x: archerPos.x, y: archerPos.y - 5, vx: 0, vy: 0, rotation: 0 }));
    }
  }, [level, archerPos.x, archerPos.y]);
  
  useEffect(() => {
    setIsClient(true);
    if (Tone.getContext().state !== 'running') {
        Tone.start();
    }
    
    synth.current = new Tone.Synth().toDestination();
    noiseSynth.current = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.005, decay: 0.1, sustain: 0 },
    }).toDestination();
    finalWinSynth.current = new Tone.Synth().toDestination();
    bgSynth.current = new Tone.PolySynth(Tone.Synth, {
      envelope: { attack: 0.02, decay: 0.1, sustain: 0.3, release: 1 },
    }).toDestination();
    bgSynth.current.volume.value = -12;

    bgMusic.current = new Tone.Sequence((time, note) => {
      bgSynth.current?.triggerAttackRelease(note, '8n', time);
    }, ['C3', ['E3', 'G3'], 'F3', ['A3', 'C4']], '2n').start(0);
    
    Tone.Transport.bpm.value = 100;

    const handleResize = () => setupPositions();
    window.addEventListener('resize', handleResize);
    
    const id = setTimeout(setupPositions, 50);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(id);
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      Tone.Transport.stop();
      Tone.Transport.cancel();
      bgMusic.current?.dispose();
      synth.current?.dispose();
      noiseSynth.current?.dispose();
      bgSynth.current?.dispose();
      finalWinSynth.current?.dispose();
    };
  }, [setupPositions]);

  useEffect(() => {
    if (Tone.getContext().state !== 'running') {
        Tone.start();
    }
    if (gameState === 'ready' || gameState === 'firing' || (gameState === 'hit' && level < 3) ) {
      if (Tone.Transport.state !== 'started') {
        Tone.Transport.start();
      }
    } else { // 'welcome', 'game_over', or final win
      Tone.Transport.stop();
    }
  }, [gameState, level]);

  useEffect(() => {
    if (levels[level].targetBehavior !== 'moving' || dimensions.height === 0) return;
    if (gameState !== 'ready' && gameState !== 'firing') return;

    let animId: number;
    const moveTarget = () => {
        const newY = baseTargetY.current + Math.sin(Date.now() / 800) * (dimensions.height * 0.1);
        setTargetPos(prev => ({ ...prev, y: newY }));
        animId = requestAnimationFrame(moveTarget);
    };
    animId = requestAnimationFrame(moveTarget);

    return () => cancelAnimationFrame(animId);
  }, [level, dimensions.height, gameState]);

  useEffect(() => {
    setTargetIsVisible(true);
    if (levels[level].targetBehavior !== 'disappearing') return;
    if (gameState !== 'ready' && gameState !== 'firing') return;
    
    const visibilityInterval = setInterval(() => {
        setTargetIsVisible(prev => !prev);
    }, 500);

    return () => clearInterval(visibilityInterval);
  }, [level, gameState]);

  const playFinalWinSound = useCallback(() => {
    if (!finalWinSynth.current) return;
    if (Tone.getContext().state !== 'running') Tone.start();
    const now = Tone.now();
    const notes = ["C5", "E5", "G5", "C6", "G5", "E5", "C5"];
    notes.forEach((note, i) => {
        finalWinSynth.current?.triggerAttackRelease(note, "16n", now + i * 0.1);
    });
    finalWinSynth.current?.triggerAttackRelease("C6", "4n", now + notes.length * 0.1);
  }, []);

  const playWinSound = useCallback(() => {
    if (!synth.current) return;
    if (Tone.getContext().state !== 'running') Tone.start();
    const now = Tone.now();
    ["C5", "E5", "G5", "C6"].forEach((note, i) => {
      synth.current?.triggerAttackRelease(note, "16n", now + i * 0.15);
    });
  }, []);

  const handleWin = useCallback(() => {
    const currentLevel = mutableState.current.level;
    if (currentLevel === 3) {
      playFinalWinSound();
    } else {
      playWinSound();
    }

    setGameState('hit');

    if (currentLevel < 3) {
        setDialogContent({
            title: `Level ${currentLevel} Complete!`,
            description: `On to the next challenge!`,
            buttonText: 'Next Level'
        });
    } else {
        setDialogContent({
            title: 'Love Wins!',
            description: 'Happy Valentines my bebe Samsam ko na wifey yarns, I love you so much!',
            buttonText: 'Play Again?'
        });
    }
  }, [playWinSound, playFinalWinSound]);

  const launchArrow = () => {
    if (gameState !== 'ready' || arrowsLeft <= 0) return;
    if (Tone.getContext().state !== 'running') Tone.start();
    
    noiseSynth.current?.triggerAttack();
    setArrowsLeft(prev => prev - 1);
    
    const rad = -angle * (Math.PI / 180);
    const initialVelocity = (power / 100) * 20 * (dimensions.width / 800);

    setArrowState({
      x: archerPos.x,
      y: archerPos.y - 5,
      vx: initialVelocity * Math.cos(rad),
      vy: initialVelocity * Math.sin(rad),
      rotation: -angle,
    });
    setGameState('firing');
  };
  
  useEffect(() => {
    if (gameState !== 'firing') return;

    let animId: number;
    const gameLoop = () => {
      let currentArrow = mutableState.current.arrowState;
      const { targetPos, targetIsVisible, level, dimensions, arrowsLeft } = mutableState.current;

      if (dimensions.width === 0) {
        animId = requestAnimationFrame(gameLoop);
        return;
      }
      
      currentArrow = {
        ...currentArrow,
        x: currentArrow.x + currentArrow.vx,
        y: currentArrow.y + currentArrow.vy,
        vy: currentArrow.vy + GRAVITY,
        rotation: (Math.atan2(currentArrow.vy, currentArrow.vx) * 180) / Math.PI,
      };
      setArrowState(currentArrow);
      
      const dist = Math.sqrt(Math.pow(currentArrow.x - targetPos.x, 2) + Math.pow(currentArrow.y - targetPos.y, 2));
      
      const hitCondition = levels[level].targetBehavior !== 'disappearing' || targetIsVisible;
      if (dist < dimensions.width * 0.035 && hitCondition) {
        handleWin();
        return;
      }

      if (currentArrow.y > dimensions.height || currentArrow.x > dimensions.width || currentArrow.x < 0) {
        if (arrowsLeft > 0) {
          setGameState('ready');
        } else {
          setGameState('game_over');
          setDialogContent({
            title: 'Game Over',
            description: "You've run out of arrows!",
            buttonText: 'Try Again'
          });
        }
        return;
      }

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [gameState, handleWin]);


  const handleDialogAction = () => {
    if (gameState === 'hit') {
        const nextLevel = (level < 3 ? level + 1 : 1) as Level;
        setLevel(nextLevel);
    } else if (gameState === 'game_over') {
        setLevel(1);
    }
    setGameState('ready');
  };

  return {
    isClient,
    angle,
    setAngle,
    power,
    setPower,
    level,
    arrowsLeft,
    arrowState,
    gameState,
    setGameState,
    dimensions,
    archerPos,
    targetPos,
    targetIsVisible,
    dialogContent,
    launchArrow,
    handleDialogAction,
  };
};
