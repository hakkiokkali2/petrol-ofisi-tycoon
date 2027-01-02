import {
  iconSvg,
} from '../../assets/svgIcons';
import {
  OFFICE_MAX_LEVEL,
  SHIFT_MODES,
  STAFF_DAILY_BASE_SALARY,
  STAFF_ID_LIST,
  STAFF_MAX_LEVEL,
  STAFF_ROLE_META,
  STAFF_TRAINING_MAX_LEVEL,
  STAFF_UPGRADES,
} from '../../core/config';
import {
  getBulkStaffPromotePlan,
  getMaxStaffAllowed,
  getMemberLevelBonusPct,
  getRequiredExpansionTierForStaff,
  getRosterRoleSpeedMultiplier,
  getStaffEfficiencyMultiplier,
  getStaffMemberDailySalary,
  getStaffPayrollSummary,
  getStaffPromoteCost,
  getStaffTrainingCost,
  getUpgradeCost,
  isGodMode,
} from '../../core/economy';
import {
  escapeHtml,
  formatTL,
} from '../../core/format';
import type {
  ShiftMode,
} from '../../core/types';
import { type TabRenderContext, formatSalaryTL, formatPercentTr } from './shared';

export function buildStaffTab(ctx: TabRenderContext): string {
  const ops = ctx.state.staffOps;
  const god = isGodMode(ctx.state);
  const officeLvl = Math.max(1, Math.min(OFFICE_MAX_LEVEL, Math.floor(ctx.state.officeLevel ?? 1)));
  const effPct = Math.round(getStaffEfficiencyMultiplier(ctx.state) * 100);
  const payroll = getStaffPayrollSummary(ctx.state);
  const roster = Array.isArray(ctx.state.staffRoster) ? ctx.state.staffRoster : [];

  // Ensure role filter stays valid if counts changed (e.g. branch reset)
  if (
    ctx.staffRoleFilter !== 'all' &&
    !roster.some((m) => m.role === ctx.staffRoleFilter)
  ) {
    ctx.staffRoleFilter = 'all';
  }

  const summaryBarHtml = `
    <div class="staff-summary-bar" data-card-id="staff-summary-bar">
      <div class="staff-kpi">
        <span class="staff-kpi-label">Personel</span>
        <strong class="staff-kpi-val">${payroll.totalStaff}</strong>
      </div>
      <div class="staff-kpi">
        <span class="staff-kpi-label">Ort. Seviye</span>
        <strong class="staff-kpi-val">${payroll.totalStaff > 0 ? `Sv. ${payroll.averageLevel.toFixed(1).replace('.', ',')}` : '—'}</strong>
      </div>
      <div class="staff-kpi">
        <span class="staff-kpi-label">Günlük Maaş</span>
        <strong class="staff-kpi-val is-salary">${formatSalaryTL(payroll.totalDailySalary)}</strong>
      </div>
      <div class="staff-kpi">
        <span class="staff-kpi-label">Ort. Verim</span>
        <strong class="staff-kpi-val is-bonus">+%${formatPercentTr(payroll.averageBonusPct)}</strong>
      </div>
      <div class="staff-kpi">
        <span class="staff-kpi-label">Maks. Sv.</span>
        <strong class="staff-kpi-val is-gold">${payroll.maxedCount}</strong>
      </div>
    </div>
  `;

  const shiftModesHtml = (['standard', 'double', 'extended'] as ShiftMode[])
    .map((modeId) => {
      const def = SHIFT_MODES[modeId];
      const active = ops.shiftMode === modeId;
      const shortName =
        modeId === 'standard' ? 'Standart' : modeId === 'double' ? 'Çift Vardiya' : 'Yoğun Mesai';
      const speedPct = Math.round(def.speedMult * 100);
      const premDaily = Math.round(payroll.baseDailySalary * (def.salaryMult - 1) * 100) / 100;
      const costMeta = def.shiftPremiumPct <= 0
          ? 'Ek prim yok'
          : payroll.baseDailySalary > 0
            ? `+%${def.shiftPremiumPct} (+${formatSalaryTL(premDaily)}/gün)`
            : `+%${def.shiftPremiumPct} prim`;
      return `
        <button
          type="button"
          class="shift-mode-btn ${active ? 'is-active' : ''}"
          data-action="set-shift-mode"
          data-mode="${modeId}"
          aria-pressed="${active ? 'true' : 'false'}"
          title="${escapeHtml(def.desc)}"
        >
          <span class="shift-mode-name">${shortName}</span>
          <span class="shift-mode-meta">Hız %${speedPct} · ${costMeta}</span>
        </button>
      `;
    })
    .join('');

  const shiftStripHtml = `
    <div id="shift-ops-section" class="staff-shift-compact" data-card-id="staff-shift-ops">
      <div class="staff-shift-head">
        <span class="staff-shift-title">${iconSvg('gauge', 14)} Vardiya Düzeni</span>
        <span class="staff-eff-pill" data-bind="staff-eff-val">Ekip Verimi %${effPct}</span>
      </div>
      <div class="shift-mode-grid">${shiftModesHtml}</div>
    </div>
  `;

  const subTabsHtml = `
    <button class="open-service" data-action="service-center" data-section="staff">Otomotiv personeli ↗</button>
    <div class="subtab-bar staff-subtab-bar" role="tablist" aria-label="Personel yönetim sekmeleri">
      <button
        type="button"
        role="tab"
        class="subtab-btn ${ctx.staffSubTab === 'hire' ? 'is-active' : ''}"
        data-action="set-staff-subtab"
        data-subtab="hire"
        aria-selected="${ctx.staffSubTab === 'hire' ? 'true' : 'false'}"
      >
        ${iconSvg('staff', 14)}
        <span>İşe Al</span>
      </button>
      <button
        type="button"
        role="tab"
        class="subtab-btn ${ctx.staffSubTab === 'team' ? 'is-active' : ''}"
        data-action="set-staff-subtab"
        data-subtab="team"
        aria-selected="${ctx.staffSubTab === 'team' ? 'true' : 'false'}"
      >
        ${iconSvg('award', 14)}
        <span>Ekibim (${roster.length})</span>
      </button>
      <button
        type="button"
        role="tab"
        class="subtab-btn ${ctx.staffSubTab === 'training' ? 'is-active' : ''}"
        data-action="set-staff-subtab"
        data-subtab="training"
        aria-selected="${ctx.staffSubTab === 'training' ? 'true' : 'false'}"
      >
        ${iconSvg('graduationCap', 14)}
        <span>Eğitim</span>
      </button>
    </div>
  `;

  let bodyHtml = '';

  if (ctx.staffSubTab === 'hire') {
    const hireCardsHtml = STAFF_UPGRADES.map((def) => {
      const hired = ctx.state.staff[def.id];
      const effectiveMax = god ? def.maxLevel : Math.min(def.maxLevel, getMaxStaffAllowed(ctx.state, def.id));
      const maxed = hired >= def.maxLevel;
      const cappedByExpansion = !god && !maxed && hired >= effectiveMax;
      const reqTier = cappedByExpansion ? getRequiredExpansionTierForStaff(def.id, hired + 1) : null;
      const needsHigherOffice =
        cappedByExpansion &&
        (reqTier === null || reqTier <= ctx.state.stationExpansion) &&
        officeLvl < OFFICE_MAX_LEVEL;
      const nextOfficeForStaff = Math.min(OFFICE_MAX_LEVEL, officeLvl + 1);
      const cost = getUpgradeCost(def, hired);
      const canBuy = !maxed && (god || (!cappedByExpansion && ctx.state.cash >= cost));
      const baseSalary = STAFF_DAILY_BASE_SALARY[def.id] ?? 150;
      const roleMeta = STAFF_ROLE_META[def.id];

      return `
        <article class="upgrade-card staff-hire-card ${cappedByExpansion ? 'is-expansion-capped' : ''}" data-card-id="staff-${def.id}">
          <div class="staff-card-top">
            <div class="card-icon card-icon-gold">${iconSvg(def.icon, 20)}</div>
            <div class="card-info">
              <div class="card-head">
                <h3>${escapeHtml(roleMeta?.title ?? def.name)}</h3>
                <span class="staff-count-badge">${hired} / ${effectiveMax} çalışan</span>
              </div>
              <p class="card-desc">${escapeHtml(def.description)}</p>
            </div>
          </div>
          <div class="staff-hire-metrics">
            <div class="staff-metric-row">
              <span>İşe alım maliyeti</span>
              <strong>${maxed ? 'Tam Kadro' : formatTL(cost)}</strong>
            </div>
            <div class="staff-metric-row">
              <span>Günlük temel maaş</span>
              <strong>${`${formatSalaryTL(baseSalary)} / gün`}</strong>
            </div>
            <div class="staff-metric-row">
              <span>Katkı</span>
              <strong>${escapeHtml(def.effectText(Math.max(1, hired)))}</strong>
            </div>
          </div>
          <div class="staff-card-footer">
            <div class="staff-card-meta">
              ${
                needsHigherOffice
                  ? `<div class="office-gate-pill">${iconSvg('building', 11)} <span>Ofis Sv.${nextOfficeForStaff} Gerekli</span></div>`
                  : cappedByExpansion && reqTier !== null
                    ? `<div class="pump-lock-hint staff-lock-hint">${iconSvg('expand', 11)} <span>Saha Sv.${reqTier} gerekli</span></div>`
                    : hired < def.maxLevel && effectiveMax < def.maxLevel
                      ? `<span class="staff-cap-note">Saha ve ofis yükseldikçe kadro limiti ${def.maxLevel}'e çıkar</span>`
                      : `<span class="staff-cap-note">${hired > 0 ? `Aktif ekip: ${hired} kişi` : 'İlk personelini işe al'}</span>`
              }
            </div>
            <button
              type="button"
              class="buy-btn staff-hire-btn ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : ''}"
              data-action="buy-staff"
              data-id="${def.id}"
              ${!canBuy ? 'disabled' : ''}
            >
              ${
                maxed
                  ? `${iconSvg('check', 14)} <span>TAM KADRO</span>`
                  : needsHigherOffice
                    ? `<span>Ofis Sv.${nextOfficeForStaff}</span>`
                    : cappedByExpansion && reqTier !== null
                      ? `<span>Saha Sv.${reqTier}</span>`
                      : `<span>İşe Al · ${formatTL(cost)}</span>`
              }
            </button>
          </div>
        </article>
      `;
    }).join('');

    bodyHtml = `
      <div class="panel-section">
        <div class="section-row">
          <h2 class="section-title">Yeni Personel İşe Al</h2>
          <span class="section-hint">İşe alım çalışan sayısını artırır · Bireysel seviye Ekibim sekmesindedir</span>
        </div>
        <div class="cards-grid staff-cards-grid">${hireCardsHtml}</div>
      </div>
    `;
  } else if (ctx.staffSubTab === 'team') {
    const bulkAllPlan = getBulkStaffPromotePlan(ctx.state, 'all');
    const activeScopePlan = getBulkStaffPromotePlan(ctx.state, ctx.staffRoleFilter);
    const hiredRoles = STAFF_ID_LIST.filter((r) => roster.some((m) => m.role === r));

    const roleFilterHtml =
      hiredRoles.length > 0
        ? `
          <div class="staff-role-filters" role="group" aria-label="Mesleğe göre filtrele">
            <button
              type="button"
              class="role-filter-pill ${ctx.staffRoleFilter === 'all' ? 'is-active' : ''}"
              data-action="set-staff-role-filter"
              data-role="all"
              aria-pressed="${ctx.staffRoleFilter === 'all' ? 'true' : 'false'}"
            >Tümü (${roster.length})</button>
            ${hiredRoles
              .map((roleId) => {
                const count = roster.filter((m) => m.role === roleId).length;
                const roleMult = getRosterRoleSpeedMultiplier(ctx.state, roleId);
                const roleBonusPct = Math.round((roleMult - 1) * 100);
                const active = ctx.staffRoleFilter === roleId;
                return `
                  <button
                    type="button"
                    class="role-filter-pill ${active ? 'is-active' : ''}"
                    data-action="set-staff-role-filter"
                    data-role="${roleId}"
                    aria-pressed="${active ? 'true' : 'false'}"
                  >${escapeHtml(STAFF_ROLE_META[roleId].title)} (${count}${roleBonusPct > 0 ? ` · +%${roleBonusPct}` : ''})</button>
                `;
              })
              .join('')}
          </div>
        `
        : '';

    const bulkPanelHtml =
      roster.length > 0
        ? `
          <div class="staff-bulk-card" data-card-id="staff-bulk-panel">
            <div class="staff-bulk-head">
              <div>
                <h3 class="staff-bulk-title">${iconSvg('arrowUp', 15)} Toplu Seviye Yükseltme</h3>
                <p class="staff-bulk-sub">Her toplu işlem uygun çalışanları tam 1 seviye yükseltir (Maks. Sv.${STAFF_MAX_LEVEL}).</p>
              </div>
              <span class="staff-bulk-scope-badge">${
                ctx.staffRoleFilter === 'all'
                  ? 'Tüm Kadro'
                  : escapeHtml(STAFF_ROLE_META[ctx.staffRoleFilter].title)
              }</span>
            </div>
            <div class="staff-bulk-stats">
              <div class="staff-bulk-stat"><span>Toplam</span><strong>${activeScopePlan.totalCount}</strong></div>
              <div class="staff-bulk-stat"><span>Yükseltilebilir</span><strong>${activeScopePlan.eligibleCount}</strong></div>
              <div class="staff-bulk-stat"><span>Maks. Seviye</span><strong>${activeScopePlan.maxedCount}</strong></div>
              <div class="staff-bulk-stat"><span>Toplam Maliyet</span><strong>${formatTL(activeScopePlan.effectiveCost)}</strong></div>
              <div class="staff-bulk-stat"><span>Mevcut Günlük Maaş</span><strong>${formatSalaryTL(activeScopePlan.currentDailySalary)}</strong></div>
              <div class="staff-bulk-stat"><span>Yeni Günlük Maaş</span><strong>${formatSalaryTL(activeScopePlan.nextDailySalary)}</strong></div>
              <div class="staff-bulk-stat is-delta"><span>Günlük Maaş Farkı</span><strong>+${formatSalaryTL(activeScopePlan.dailySalaryDelta)}</strong></div>
            </div>
            <div class="staff-bulk-actions">
              <button
                type="button"
                class="btn ${bulkAllPlan.canAfford ? 'btn-gold' : 'btn-secondary'} staff-bulk-btn"
                data-action="bulk-promote-staff"
                data-scope="all"
                ${!bulkAllPlan.canAfford ? 'disabled' : ''}
              >
                ${iconSvg('arrowUp', 14)}
                <span>Tümünü Yükselt${bulkAllPlan.eligibleCount > 0 ? ` (${bulkAllPlan.eligibleCount} · ${formatTL(bulkAllPlan.effectiveCost)})` : ''}</span>
              </button>
              <button
                type="button"
                class="btn ${ctx.staffRoleFilter !== 'all' && activeScopePlan.canAfford ? 'btn-primary' : 'btn-secondary'} staff-bulk-btn"
                data-action="bulk-promote-staff"
                data-scope="role"
                ${ctx.staffRoleFilter === 'all' || !activeScopePlan.canAfford ? 'disabled' : ''}
                title="${ctx.staffRoleFilter === 'all' ? 'Mesleğe göre yükseltmek için aşağıdan bir meslek seç' : 'Seçili meslekteki tüm uygun çalışanları 1 seviye yükselt'}"
              >
                ${iconSvg('staff', 14)}
                <span>${
                  ctx.staffRoleFilter === 'all'
                    ? 'Mesleğe Göre Yükselt (Meslek seç)'
                    : `${escapeHtml(STAFF_ROLE_META[ctx.staffRoleFilter].title)} Yükselt (${activeScopePlan.eligibleCount})`
                }</span>
              </button>
            </div>
          </div>
        `
        : '';

    const filteredRoster =
      ctx.staffRoleFilter === 'all'
        ? roster
        : roster.filter((m) => m.role === ctx.staffRoleFilter);

    const rosterHtml =
      roster.length === 0
        ? `
          <div class="roster-empty-hint">
            Henüz işe alınmış personel yok. <strong>İşe Al</strong> sekmesinden personel aldığında çalışan kartları ve toplu yükseltme seçenekleri burada görünür.
          </div>
        `
        : `
          <div class="roster-grid">
            ${filteredRoster
              .map((member) => {
                const lvl = Math.max(1, Math.min(STAFF_MAX_LEVEL, Math.floor(member.level)));
                const maxed = lvl >= STAFF_MAX_LEVEL;
                const promCost = getStaffPromoteCost(member);
                const canPromote = !maxed && (god || ctx.state.cash >= promCost);
                const isDay = member.shift !== 'night';
                const roleDef = STAFF_UPGRADES.find((u) => u.id === member.role);
                const roleMeta = STAFF_ROLE_META[member.role];
                const curBonusPct = getMemberLevelBonusPct(lvl);
                const nextBonusPct = maxed ? curBonusPct : getMemberLevelBonusPct(lvl + 1);
                const curSalary = getStaffMemberDailySalary(member.role, lvl);
                const nextSalary = maxed ? curSalary : getStaffMemberDailySalary(member.role, lvl + 1);
                const starsHtml = Array.from({ length: STAFF_MAX_LEVEL }, (_, idx) =>
                  `<span class="roster-star ${idx < lvl ? 'is-filled' : ''}">${iconSvg('star', 12)}</span>`
                ).join('');

                return `
                  <article class="roster-card ${maxed ? 'is-max-level' : ''}" data-member-id="${escapeHtml(member.id)}">
                    <div class="roster-card-head">
                      <div class="roster-avatar">${iconSvg(roleDef?.icon ?? 'worker', 19)}</div>
                      <div class="roster-name-wrap">
                        <strong class="roster-name">${escapeHtml(member.name)}</strong>
                        <span class="roster-role-badge">${escapeHtml(roleMeta?.title ?? member.role)}</span>
                      </div>
                      ${
                        maxed
                          ? `<span class="roster-max-badge">${iconSvg('crown', 12)} MAKS</span>`
                          : `<span class="level-tag roster-lvl-pill">Sv. ${lvl}/${STAFF_MAX_LEVEL}</span>`
                      }
                    </div>

                    <div class="roster-meta-row">
                      <span class="roster-stars" aria-label="Seviye ${lvl} / ${STAFF_MAX_LEVEL}">${starsHtml}</span>
                      <span class="roster-shift-pill ${isDay ? 'is-day' : 'is-night'}">
                        ${iconSvg(isDay ? 'sun' : 'moon', 11)}
                        <span>${isDay ? 'Gündüz' : 'Gece'}</span>
                      </span>
                    </div>

                    <div class="roster-details">
                      <div class="roster-detail-row">
                        <span>${escapeHtml(roleMeta?.bonusLabel ?? 'Bireysel verim')}</span>
                        <strong class="is-bonus">${curBonusPct > 0 ? `+%${curBonusPct}` : 'Temel (%100)'}</strong>
                      </div>
                      ${
                        !maxed
                          ? `
                            <div class="roster-detail-row">
                              <span>Sonraki seviye</span>
                              <strong class="is-next">+%${nextBonusPct}</strong>
                            </div>
                          `
                          : ''
                      }
                      ${
                        `
                            <div class="roster-detail-row">
                              <span>Günlük maaş</span>
                              <strong>${formatSalaryTL(curSalary)}</strong>
                            </div>
                            ${
                              !maxed
                                ? `
                                  <div class="roster-detail-row">
                                    <span>Yeni günlük maaş</span>
                                    <strong>${formatSalaryTL(nextSalary)}</strong>
                                  </div>
                                `
                                : ''
                            }
                          `
                      }
                    </div>

                    ${
                      maxed
                        ? `<div class="roster-max-footer">${iconSvg('check', 13)} <span>Maksimum Seviye (Sv. 5/5)</span></div>`
                        : `
                          <button
                            type="button"
                            class="btn ${canPromote ? 'btn-gold' : 'btn-secondary'} roster-promote-btn"
                            data-action="promote-staff"
                            data-id="${escapeHtml(member.id)}"
                            ${!canPromote ? 'disabled' : ''}
                          >
                            ${iconSvg('arrowUp', 13)}
                            <span>Seviye Atlat — ${formatTL(promCost)}</span>
                          </button>
                        `
                    }
                  </article>
                `;
              })
              .join('')}
          </div>
        `;

    bodyHtml = `
      <div class="panel-section" data-card-id="staff-roster-panel">
        ${bulkPanelHtml}
        ${roleFilterHtml}
        ${rosterHtml}
      </div>
    `;
  } else {
    const trainingCardsHtml = STAFF_UPGRADES.map((def) => {
      const hired = ctx.state.staff[def.id];
      const trainLvl = ops.training[def.id] ?? 0;
      const trainMaxed = trainLvl >= STAFF_TRAINING_MAX_LEVEL;
      const trainCost = getStaffTrainingCost(def.id, trainLvl);
      const canTrain = hired >= 1 && !trainMaxed && (god || ctx.state.cash >= trainCost);
      const roleMeta = STAFF_ROLE_META[def.id];
      const curGlobalBonus = trainLvl * 3;
      const nextGlobalBonus = trainMaxed ? curGlobalBonus : (trainLvl + 1) * 3;
      const pipsHtml = Array.from({ length: STAFF_TRAINING_MAX_LEVEL }, (_, idx) =>
        `<span class="train-pip ${idx < trainLvl ? 'is-filled' : ''}"></span>`
      ).join('');

      return `
        <article class="upgrade-card staff-training-card" data-card-id="staff-train-${def.id}">
          <div class="staff-card-top">
            <div class="card-icon card-icon-cyan">${iconSvg(def.icon, 19)}</div>
            <div class="card-info">
              <div class="card-head">
                <h3>${escapeHtml(roleMeta?.title ?? def.name)}</h3>
                <span class="train-tag ${trainLvl > 0 ? 'has-training' : ''}">${iconSvg('graduationCap', 11)} Eğt. ${trainLvl}/${STAFF_TRAINING_MAX_LEVEL}</span>
              </div>
              <p class="card-desc">${escapeHtml(roleMeta?.trainingEffect ?? 'Ekip verimini artırır.')}</p>
            </div>
          </div>
          <div class="staff-train-meta">
            <div class="train-pips" aria-label="Eğitim seviyesi ${trainLvl} / ${STAFF_TRAINING_MAX_LEVEL}">${pipsHtml}</div>
            <span class="train-effect-pill">${
              trainMaxed
                ? `Aktif: +%${curGlobalBonus} genel verim`
                : `Genel verim: +%${curGlobalBonus} → +%${nextGlobalBonus}`
            }</span>
          </div>
          <div class="staff-card-footer">
            <span class="staff-cap-note">${hired > 0 ? `${hired} çalışan etkilenir` : 'Eğitim için önce personel işe al'}</span>
            <button
              type="button"
              class="train-btn ${trainMaxed ? 'is-maxed' : canTrain ? 'can-buy' : ''}"
              data-action="train-staff"
              data-id="${def.id}"
              aria-label="${escapeHtml(roleMeta?.title ?? def.name)} meslek eğitimini yükselt"
              ${!canTrain ? 'disabled' : ''}
            >
              ${
                trainMaxed
                  ? `${iconSvg('check', 13)} <span>Eğt. Maks</span>`
                  : hired < 1
                    ? `<span>Önce İşe Al</span>`
                    : `${iconSvg('graduationCap', 13)} <span>Eğit — ${formatTL(trainCost)}</span>`
              }
            </button>
          </div>
        </article>
      `;
    }).join('');

    bodyHtml = `
      <div class="panel-section" data-card-id="staff-training-panel">
        <div class="section-row">
          <h2 class="section-title">${iconSvg('graduationCap', 15)} Meslek Eğitimleri</h2>
          <span class="section-hint">Eğitim tüm meslek grubunu ve genel istasyon verimini kalıcı olarak artırır</span>
        </div>
        <div class="cards-grid staff-cards-grid">${trainingCardsHtml}</div>
      </div>
    `;
  }

  return `
    ${summaryBarHtml}
    ${shiftStripHtml}
    ${subTabsHtml}
    ${bodyHtml}
  `;
}
