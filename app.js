/* Nebula Studios · web. Los datos de CraftTerra salen de datos/craftterra.json (lo genera el servidor) y el estado,
   en directo, de api.mcsrvstat.us. Todo el texto se mete con textContent (nada de HTML de fuera). */
const $ = (id) => document.getElementById(id);
const el = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto != null) e.textContent = texto; return e; };

async function datos() {
  try { const r = await fetch('datos/craftterra.json?t=' + Math.floor(Date.now() / 300000)); return await r.json(); } catch (e) { return null; }
}

async function estado(dir) {
  try {
    const r = await fetch('https://api.mcsrvstat.us/3/' + encodeURIComponent(dir));
    const d = await r.json();
    return { online: !!d.online, jugadores: d.players ? d.players.online : 0, max: d.players ? d.players.max : 0 };
  } catch (e) { return null; }
}

function enlaces(d) {
  const e = (d && d.enlaces) || {};
  if (e.discord && $('bDiscord')) { $('bDiscord').href = e.discord; $('bDiscord').hidden = false; }
  if (e.youtube && $('bYoutube')) { $('bYoutube').href = e.youtube; $('bYoutube').hidden = false; }
  if ($('redes')) {
    [['Discord', e.discord], ['YouTube', e.youtube]].forEach(([n, u]) => { if (u) { const a = el('a', null, n); a.href = u; a.style.marginLeft = '18px'; $('redes').appendChild(a); } });
  }
}

/* ------------------------------------------------ portada */
async function portada() {
  const d = await datos();
  enlaces(d);
  if (d && d.mostrar_launcher) $('lanzador').hidden = false;
  const dir = (d && d.servidor && d.servidor.direccion) || 'rails-accesses.tun.ply.gg:3411';
  const s = await estado(dir), e = $('estado');
  if (!s) { e.lastChild.textContent = 'Estado desconocido'; return; }
  e.classList.add(s.online ? 'on' : 'off');
  e.lastChild.textContent = s.online ? 'En línea · ' + s.jugadores + ' / ' + s.max : 'Cerrado ahora';
}

/* ------------------------------------------------ CraftTerra */
async function paginaCraftTerra() {
  // pestañas (la elegida va en la dirección: #crafteos, #bestiario...)
  const botones = document.querySelectorAll('.pestanas button');
  const abrir = (p) => {
    botones.forEach(b => b.classList.toggle('on', b.dataset.p === p));
    document.querySelectorAll('.panel').forEach(s => s.hidden = s.id !== 'p-' + p);
  };
  botones.forEach(b => b.onclick = () => { abrir(b.dataset.p); history.replaceState(null, '', '#' + b.dataset.p); });
  const inicial = location.hash.slice(1);
  abrir([...botones].some(b => b.dataset.p === inicial) ? inicial : 'normas');

  const d = await datos();
  if (!d) { $('lNormas').appendChild(el('div', 'vacio', 'No se han podido cargar los datos. Prueba a recargar la página.')); return; }
  enlaces(d);
  const srv = d.servidor || {};
  $('cDir').textContent = srv.direccion || '';
  $('cVersion').textContent = (srv.version || '1.21.11').replace('Minecraft ', '');
  $('cHorario').textContent = '';
  (srv.horario || []).forEach((h, i) => { if (i) $('cHorario').appendChild(document.createElement('br')); $('cHorario').appendChild(document.createTextNode(h)); });
  $('bCopiar').onclick = async () => {
    try { await navigator.clipboard.writeText(srv.direccion); $('bCopiar').textContent = '¡Copiada!'; }
    catch (e) { const r = document.createRange(); r.selectNodeContents($('cDir')); getSelection().removeAllRanges(); getSelection().addRange(r); }
    setTimeout(() => $('bCopiar').textContent = 'Copiar dirección', 1800);
  };
  if (d.actualizado) $('actualizado').textContent = 'Datos del servidor: ' + new Date(d.actualizado).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });

  // estado en directo
  estado(srv.direccion).then(s => {
    const b = $('cEstado'); b.textContent = '';
    const p = el('span'); p.style.cssText = 'width:12px;height:12px;border-radius:50%;background:' + (s && s.online ? 'var(--ok)' : 'var(--mal)');
    b.append(p, document.createTextNode(s ? (s.online ? 'Abierto' : 'Cerrado') : '¿?'));
    b.style.color = s && s.online ? 'var(--ok)' : 'var(--mal)';
    $('cEstadoTxt').textContent = s && s.online ? 'Ahora mismo' : 'Mira el horario';
    if (s && s.online) { $('cJug').textContent = s.jugadores + ' / ' + s.max; $('cBarra').style.width = (100 * s.jugadores / Math.max(1, s.max)) + '%'; }
  });

  // normas
  const ln = $('lNormas');
  if (!d.normas.length) ln.appendChild(el('div', 'vacio', 'Las normas se publicarán aquí muy pronto.'));
  d.normas.forEach((n, i) => { const f = el('div', 'fila'); f.append(el('span', 'num', String(i + 1).padStart(2, '0')), el('span', null, n)); ln.appendChild(f); });

  // bestiario
  const b = d.bestiario || { descubiertas: [], sin_descubrir: 0 };
  $('tBest').textContent = b.descubiertas.length + ' criaturas descubiertas · las demás aparecen cuando salen en la ruleta amarilla o se abre su dimensión';
  b.descubiertas.forEach(m => {
    const c = el('div', 'bicho'); const r = el('div', 'ret', m.nombre[0]); r.style.color = m.color;
    c.append(r, el('b', null, m.nombre), el('small', null, m.zona + (m.vida ? ' · ' + m.vida / 2 + ' ♥' : '')));
    $('lBest').appendChild(c);
  });
  for (let i = 0; i < Math.min(b.sin_descubrir, 8); i++) {
    const c = el('div', 'bicho oculto'); c.append(el('div', 'ret', '?'), el('b', null, '???'), el('small', null, 'Sin descubrir'));
    $('lBest').appendChild(c);
  }

  // ruletas
  if (!d.ruletas.length) $('lRul').appendChild(el('div', 'vacio', 'Todavía no ha salido ninguna ruleta.'));
  d.ruletas.forEach(r => {
    const f = el('div', 'ruleta'); f.style.borderLeftColor = r.hex;
    const t = el('div'); t.style.minWidth = '0';
    const fecha = new Date(r.cuando).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
    t.append(el('span', 'cab2', (r.nombre + ' · ' + r.categoria + ' · ' + fecha).toUpperCase()), el('b', null, r.titulo));
    (r.texto || []).forEach(x => t.appendChild(el('p', null, x)));
    f.appendChild(t); $('lRul').appendChild(f);
  });

  // comandos
  d.comandos.forEach(([c, t]) => { const f = el('div', 'cmd'); f.append(el('code', null, c), el('span', null, t)); $('lCmd').appendChild(f); });

  // crafteos (con la foto de la mesa de crafteo)
  if (!d.crafteos.length) $('lCraft').appendChild(el('div', 'vacio', 'Aún no se ha descubierto ninguna receta especial.'));
  d.crafteos.forEach(k => {
    if (k.pasos) {                                                     // una mejora: paso a paso
      const c = el('div', 'cadena');
      c.appendChild(el('h3', null, k.nombre));
      (k.descripcion || []).forEach(x => c.appendChild(el('p', null, x)));
      k.pasos.forEach((p, i) => {
        const f = el('div', 'receta');
        const img = el('img'); img.src = 'recetas/' + p.imagen; img.alt = 'Paso ' + (i + 1) + ': ' + p.titulo; img.loading = 'lazy';
        const t = el('div', 'txt');
        t.append(el('span', 'paso', 'PASO ' + (i + 1) + ' · ' + p.como.toUpperCase()), el('h3', null, p.titulo));
        const ul = el('ul'); (p.ingredientes || []).forEach(x => ul.appendChild(el('li', null, x.cantidad + ' × ' + x.nombre)));
        t.append(el('span', null, 'Necesitas:'), ul);
        if (p.nota) t.appendChild(el('p', null, p.nota));
        f.append(img, t); c.appendChild(f);
      });
      $('lCraft').appendChild(c);
      return;
    }
    const f = el('div', 'receta');
    const img = el('img'); img.src = 'recetas/' + k.imagen; img.alt = 'Receta de ' + k.nombre + ' en la mesa de crafteo'; img.loading = 'lazy';
    const t = el('div', 'txt'); t.appendChild(el('h3', null, k.nombre));
    (k.descripcion || []).forEach(x => t.appendChild(el('p', null, x)));
    const ul = el('ul'); (k.ingredientes || []).forEach(i => ul.appendChild(el('li', null, i.cantidad + ' × ' + i.nombre)));
    t.append(el('span', null, 'Necesitas:'), ul);
    f.append(img, t); $('lCraft').appendChild(f);
  });

  // enlaces
  const e = d.enlaces || {};
  [['discord', 'Discord', 'Avisos, ayuda y el chat de la comunidad'], ['yt', 'YouTube', 'Los episodios de CraftTerra']].forEach(([cl, n, t], i) => {
    const u = i ? e.youtube : e.discord;
    const a = el('a', cl); a.append(el('b', null, n), el('span', null, u ? t : 'Muy pronto'));
    if (u) { a.href = u; a.target = '_blank'; a.rel = 'noopener'; } else a.style.opacity = '.55';
    $('lEnl').appendChild(a);
  });
}
