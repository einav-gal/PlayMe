// Selection rules migrated from the existing game; the mission bank stays on the server.
export function selectMission(state, bank, suit, value) {
 const currentMode=state.mode,currentRound=state.round,turnIndexInRound=state.turn;
 const equipmentSettings=state.equipment,playerRolesByMode={[currentMode]:state.roles};
 const activeMissionsPool=bank.pools,activePictureCardsPool=bank.pictures;
 const cardValuesByPhase={1:['2','3','4','5','6'],2:['7','8','9','10'],3:['J','Q','K','A']};
 const getTotalTurnsInPhase=()=>state.players.length*2;
 const getCurrentAbsoluteTurnIndex=()=>(state.round-1)*state.players.length+state.turn;
    function getPlayerRole(index) {
      return (playerRolesByMode[currentMode] || [])[index] || 'any';
    }

    function isMissionAllowedForTurn(mission, suit) {
      if (mission.modes && !mission.modes.includes(currentMode)) return false;
      if (mission.allowedSuits && !mission.allowedSuits.includes(suit)) return false;
      if (mission.audience && mission.audience !== 'all' && getPlayerRole(turnIndexInRound) !== mission.audience) return false;
      if (mission.requiresOtherMan && (playerRolesByMode[currentMode] || []).filter(role => role === 'male').length < 2) return false;
      if (mission.partnerGender) {
        const red = suit === '♥' || suit === '♦';
        if (currentMode === 'group') {
          return getPlayersList().some((_, index) => index !== turnIndexInRound && getPlayerRole(index) === mission.partnerGender);
        }
        const partnerIndex = currentMode === 'foursome' ? turnIndexInRound ^ (red ? 3 : 1)
          : currentMode === 'couple' ? turnIndexInRound ^ 1 : (turnIndexInRound + 1) % getPlayersList().length;
        if (getPlayerRole(partnerIndex) !== mission.partnerGender) return false;
      }
      return true;
    }

    function getPlayersList() {
      return state.players;
    }

    function isMissionAllowedByEquipment(mission) {
      const text = ((mission.touchAction || '') + ' ' + (mission.stripAction || '') + ' ' + (mission.oilStatus || '')).toLowerCase();
      if ((mission.requiredEquipmentAll || []).some(key => !equipmentSettings[key])) return false;
      const equipmentAlternatives = mission.requiredEquipmentAny || [];
      if (equipmentAlternatives.length && !equipmentAlternatives.some(key => equipmentSettings[key])) return false;

      if (mission.equipmentExplicit) return true;
      if (!equipmentSettings.oil) {
        if (mission.isOil || text.includes('שמן') || text.includes('בודי מסאז') || text.includes('בודי-מסאז') || text.includes('גלישה')) {
          return false;
        }
      }

      if (!equipmentSettings.ice) {
        if (text.includes('קרח') || text.includes('קובייה') || text.includes('קפוא')) {
          return false;
        }
      }

      if (!equipmentSettings.blindfold) {
        if (text.includes('כיסוי עיניים') || text.includes('עיניים מכוסות')) {
          return false;
        }
      }

      if (!equipmentSettings.silk) {
        if (text.includes('משי') || text.includes('צעיף') || text.includes('סאטן') || text.includes('מטפחת') || text.includes('נוצה') || text.includes('נוצות')) {
          return false;
        }
      }

      if (!equipmentSettings.toys && !equipmentAlternatives.includes('toys') && text.includes('צעצוע')) return false;
      if (!equipmentSettings.vibrators && !equipmentAlternatives.includes('vibrators') && text.includes('ויברטור')) return false;

      if (!equipmentSettings.chaser) {
        if (text.includes("צ'ייסר") || (text.includes('שוט') && !(mission.requiredEquipmentAll || []).includes('whip')) || text.includes('לגימה') || text.includes('אלכוהול')) {
          return false;
        }
      }

      return true;
    }

    const usedMissionKeys = new Set(state.used || []);
    let lastMissionKey = state.last || '';
    const missionLastPlayer = new Map(state.lastPlayer || []);
    const missionLastDraw = new Map(state.lastDraw || []);
    const missionPlayers = new Map(state.missionPlayers || []);
    let missionDrawSequence = state.sequence || 0;
    const missionKey = mission => (mission.touchAction || '').trim().replace(/\s+/g, ' ');
    const currentMissionPlayerKey = () => `${currentMode}:${turnIndexInRound}`;

    function eligibleMissionChoices(items) {
      const unique = new Map();
      const player = currentMissionPlayerKey();
      for (const mission of items) {
        const key = missionKey(mission);
        if (key && key !== lastMissionKey && missionLastPlayer.get(key) !== player
          && (!mission.repeatForOthers || !(missionPlayers.get(key) || []).includes(player))) unique.set(key, mission);
      }
      return [...unique.values()];
    }

    function oldestMissionChoices(items) {
      if (!items.length) return [];
      const oldest = Math.min(...items.map(m => missionLastDraw.get(missionKey(m)) || 0));
      return items.filter(m => (missionLastDraw.get(missionKey(m)) || 0) === oldest);
    }

    function recordMissionDraw(mission) {
      if (!mission) return null;
      lastMissionKey = missionKey(mission);
      usedMissionKeys.add(lastMissionKey);
      missionLastPlayer.set(lastMissionKey, currentMissionPlayerKey());
      missionPlayers.set(lastMissionKey, [...new Set([...(missionPlayers.get(lastMissionKey) || []), currentMissionPlayerKey()])]);
      missionLastDraw.set(lastMissionKey, ++missionDrawSequence);
      return {...mission};
    }


    const physicalCoupleMissionIds = new Set([
      'collection_v3_mirror', 'collection_v3_palm', 'round_v8_hands', 'collection_v3_silent_invitation',
      'round_v8_drawing', 'collection_v3_feet', 'collection_v3_back_breath',
      'collection_v3_feather', 'agreed_v6_chest', 'requested_v26_chest_female', 'equipment_v16_ice_drawing',
      'collection_v3_blind_texture', 'collection_v3_body', 'requested_v17_ice_body',
      'collection_v3_kiss', 'collection_v3_slowdance', 'collection_v3_hand_balance', 'collection_v3_scarf_flow'
    ]);

    function selectCoupleMission(all, phase) {
      if (!all.length) return null;
      const turn = (phase - 1) * getTotalTurnsInPhase() + getCurrentAbsoluteTurnIndex();
      const wantsPair = turn % 5 !== 4;
      const matchesCategory = m => wantsPair ? m.participation === 'pair' : m.participation === 'solo';
      const unseen = all.filter(m => (!usedMissionKeys.has(missionKey(m)) || m.repeatForOthers));
      // Fresh tasks first; pair preference never bypasses repetition restrictions.
      const available = unseen.length ? unseen : oldestMissionChoices(all);
      const category = available.filter(matchesCategory);
      const choices = category.length ? category : available;
      const weight = m => physicalCoupleMissionIds.has(m.id) ? 3 : 1;
      let pick = Math.random() * choices.reduce((sum, m) => sum + weight(m), 0);
      return choices.find(m => (pick -= weight(m)) < 0) || choices[choices.length - 1];
    }

    function getRandomMissionFromPool(phase, suit, value) {
      const isPicture = ['10', 'J', 'Q', 'K', 'A'].includes(value);
      const allowed = mission => (phase !== 1 || (mission.round || 1) === (currentRound === 1 ? 1 : 2))
        && isMissionAllowedByEquipment(mission) && isMissionAllowedForTurn(mission, suit)
        && (phase !== 3 || (mission.stagePosition !== 'start' || getCurrentAbsoluteTurnIndex() < state.players.length)
          && (mission.stagePosition !== 'end' || getCurrentAbsoluteTurnIndex() >= getTotalTurnsInPhase() - Math.min(3,state.players.length)));
      const phasePool = activeMissionsPool[phase] || {};
      const preferred = isPicture ? (activePictureCardsPool[value] || []) : (phasePool[suit] || []);
      const phasePictures = (cardValuesByPhase[phase] || []).flatMap(v => activePictureCardsPool[v] || []);
      let all = eligibleMissionChoices([...Object.values(phasePool).flat(), ...phasePictures].filter(allowed));
      // Reserve the opening and closing windows before suit/category preferences.
      if (phase === 3) {
        const position = getCurrentAbsoluteTurnIndex() === 0 ? 'start'
          : getCurrentAbsoluteTurnIndex() >= getTotalTurnsInPhase() - Math.min(3,state.players.length) ? 'end' : null;
        const priority = all.filter(m => m.stagePosition === position && !usedMissionKeys.has(missionKey(m)));
        if (priority.length) all = priority;
      }
      if (currentMode === 'couple') return recordMissionDraw(selectCoupleMission(all, phase));
      const preferredKeys = new Set(preferred.map(missionKey));
      const unseen = all.filter(m => (!usedMissionKeys.has(missionKey(m)) || m.repeatForOthers));
      let choices = unseen.filter(m => preferredKeys.has(missionKey(m)));
      if (!choices.length) choices = unseen.length ? unseen : oldestMissionChoices(all);
      const mission = choices.length ? choices[Math.floor(Math.random() * choices.length)] : null;
      return recordMissionDraw(mission);
    }


 const mission=getRandomMissionFromPool(state.phase,suit,value);
 Object.assign(state,{used:[...usedMissionKeys],last:lastMissionKey,lastPlayer:[...missionLastPlayer],lastDraw:[...missionLastDraw],sequence:missionDrawSequence,missionPlayers:[...missionPlayers]});
 return mission;
}
