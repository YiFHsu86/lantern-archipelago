(function (global) {
  'use strict';

  function createQuestSystem(world, audio) {
    const lm = world.landmarks;

    function buildSteps() {
      return [
        {
          id: 'pickup_oil',
          questIndex: 0,
          questTitle: '1. Dusk Delivery',
          objective: 'Collect Spiced Lantern Oil from Merchant Lin at Harbor Market.',
          island: 'Harbor Market Isle',
          prompt: 'Collect Spiced Lantern Oil',
          x: lm.market.interactX,
          y: lm.market.interactY,
          radius: 78,
          toast: 'Collected Spiced Lantern Oil! Sail north to Moonpetal Shrine.'
        },
        {
          id: 'deliver_shrine',
          questIndex: 0,
          questTitle: '1. Dusk Delivery',
          objective: 'Sail to Moonpetal Shrine (NW) and deliver the oil to Keeper Hana.',
          island: 'Moonpetal Shrine Isle',
          prompt: 'Deliver Lantern Oil to Shrine',
          x: lm.shrine.interactX,
          y: lm.shrine.interactY,
          radius: 82,
          completesQuest: true,
          toast: 'Quest 1 Complete! Next: recover the lost lens at Reef of Wrecks.'
        },
        {
          id: 'find_lens',
          questIndex: 1,
          questTitle: '2. Sunken Treasure Hunt',
          objective: 'Search the Shipwreck at Reef of Wrecks (SW) for the Brass Lens.',
          island: 'Reef of Wrecks',
          prompt: 'Recover Brass Fresnel Lens',
          x: lm.shipwreck.interactX,
          y: lm.shipwreck.interactY,
          radius: 82,
          toast: 'Found the Brass Fresnel Lens! Sail east to Ember Peak Volcano.'
        },
        {
          id: 'gather_ember',
          questIndex: 1,
          questTitle: '2. Sunken Treasure Hunt',
          objective: 'Gather a glowing Ember Core near Ember Peak Volcano (SE).',
          island: 'Ember Peak Isle',
          prompt: 'Harvest Ember Core Crystal',
          x: lm.volcano.interactX,
          y: lm.volcano.interactY,
          radius: 82,
          completesQuest: true,
          toast: 'Quest 2 Complete! Sail north to Beacon Rock to light the Lighthouse.'
        },
        {
          id: 'light_lighthouse',
          questIndex: 2,
          questTitle: '3. Light the Great Lighthouse',
          objective: 'Install the lens and ignite the Great Lighthouse on Beacon Rock (NE).',
          island: 'Beacon Rock Isle',
          prompt: 'Ignite the Great Lighthouse',
          x: lm.lighthouse.interactX,
          y: lm.lighthouse.interactY,
          radius: 88,
          completesQuest: true,
          lightsBeacon: true,
          toast: 'The Great Lighthouse blazes across the Lantern Archipelago!'
        }
      ];
    }

    const state = {
      steps: buildSteps(),
      stepIndex: 0,
      completedQuests: 0,
      totalQuests: 3,
      allComplete: false,
      collectedLens: false,
      collectedEmber: false,
      toastText: '',
      toastTimer: 0,
      celebrationTimer: 0
    };

    function showToast(text, duration) {
      state.toastText = text;
      state.toastTimer = duration || 4.2;
    }

    function reset() {
      state.steps = buildSteps();
      state.stepIndex = 0;
      state.completedQuests = 0;
      state.allComplete = false;
      state.collectedLens = false;
      state.collectedEmber = false;
      state.toastText = '';
      state.toastTimer = 0;
      state.celebrationTimer = 0;
      world.lighthouseLit = false;
    }

    function getCurrentStep() {
      if (state.allComplete || state.stepIndex >= state.steps.length) return null;
      return state.steps[state.stepIndex];
    }

    function isNearCurrentTarget(player) {
      const step = getCurrentStep();
      if (!step || player.inBoat) return false;
      return Math.hypot(player.x - step.x, player.y - step.y) <= step.radius;
    }

    function tryInteract(player) {
      const step = getCurrentStep();
      if (!step || player.inBoat) return { ok: false };
      if (Math.hypot(player.x - step.x, player.y - step.y) > step.radius) {
        return { ok: false };
      }

      if (step.id === 'find_lens') state.collectedLens = true;
      if (step.id === 'gather_ember') state.collectedEmber = true;
      if (step.completesQuest) state.completedQuests += 1;

      showToast(step.toast, 4.8);
      state.stepIndex += 1;

      if (step.lightsBeacon) {
        world.lighthouseLit = true;
        state.allComplete = true;
        state.celebrationTimer = 1.6;
        audio.playLighthouseLit();
        return { ok: true, completedAll: true, step };
      }

      audio.playQuestStep();
      return { ok: true, completedAll: false, step };
    }

    function update(dt) {
      if (state.toastTimer > 0) {
        state.toastTimer = Math.max(0, state.toastTimer - dt);
      }
      if (state.celebrationTimer > 0) {
        state.celebrationTimer = Math.max(0, state.celebrationTimer - dt);
      }
    }

    return {
      state,
      reset,
      showToast,
      getCurrentStep,
      isNearCurrentTarget,
      tryInteract,
      update
    };
  }

  global.LanternQuests = { createQuestSystem };
})(window);
