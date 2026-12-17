(() => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const modal = $('#demo-modal');
  const modalTitle = $('#modal-title');
  const modalDescription = $('#modal-description');
  const modalContent = $('#modal-content');
  const modalActions = $('#modal-actions');
  const toastElement = $('#demo-toast');
  const coverImage = $('.catalog-cover-image');
  const originalCover = coverImage?.getAttribute('src') || '';
  let toastTimer;
  let lastFocus;
  let temporaryCoverUrl = '';

  const trailConfig = {
    'dados-do-negocio': {
      title: 'Dados do Negócio',
      initialDone: 7,
      tasks: ['Nome da loja', 'Descrição', 'Categoria', 'CNPJ e dados fiscais', 'Endereço comercial', 'Contato da loja', 'Horário de atendimento']
    },
    'personalizar-visual': {
      title: 'Personalizar visual',
      initialDone: 8,
      tasks: ['Logo da loja', 'Paleta de cores', 'Banner principal', 'Página inicial', 'Vitrine de produtos', 'Categorias', 'Tipografia', 'Ícones da loja', 'Destaques da home', 'Rodapé e links']
    },
    'configurar-loja': {
      title: 'Configurar Loja',
      initialDone: 3,
      tasks: ['Formas de pagamento', 'Opções de entrega', 'Endereço na web', 'Busca de produtos', 'Atendimento', 'Política de troca', 'Privacidade', 'Notificações', 'Revisão final']
    }
  };

  const trailState = Object.fromEntries(Object.entries(trailConfig).map(([id, trail]) => [
    id,
    trail.tasks.map((label, index) => ({ label, done: index < trail.initialDone }))
  ]));

  function showToast(message) {
    toastElement.textContent = message;
    toastElement.hidden = false;
    toastElement.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastElement.classList.remove('visible');
      toastElement.hidden = true;
    }, 3200);
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    modalContent.replaceChildren();
    modalActions.replaceChildren();
    if (lastFocus?.isConnected) lastFocus.focus();
  }

  function openModal({ title, description, content = '', actions = [] }) {
    lastFocus = document.activeElement;
    modalTitle.textContent = title;
    modalDescription.textContent = description;
    modalContent.innerHTML = content;
    modalActions.replaceChildren();

    const finalActions = actions.length ? actions : [{ label: 'Fechar', primary: true, onClick: closeModal }];
    finalActions.forEach((action) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `modal-button${action.primary ? ' primary' : ''}`;
      button.textContent = action.label;
      button.addEventListener('click', action.onClick || closeModal);
      modalActions.append(button);
    });

    modal.hidden = false;
    document.body.classList.add('modal-open');
    $('.modal-close', modal).focus();
  }

  function progressFor(id) {
    const state = trailState[id] || [];
    return { done: state.filter((item) => item.done).length, total: state.length };
  }

  function updateTrailCard(id) {
    const card = document.getElementById(id);
    const state = trailState[id];
    if (!card || !state) return;

    const { done, total } = progressFor(id);
    const complete = done === total;
    const ring = $('.progress-ring', card);
    ring.style.setProperty('--progress', `${Math.round((done / total) * 100)}%`);
    $('span', ring).textContent = `${done}/${total}`;
    ring.setAttribute('aria-label', `${done} de ${total} etapas concluídas`);
    card.classList.toggle('complete', complete);

    const completeLabel = $('.complete-label', card);
    if (completeLabel) completeLabel.innerHTML = `<i></i>${complete ? 'Trilha completa' : `${done}/${total} etapas`}`;
    const note = $('.progress-note', card);
    if (note) note.textContent = complete ? 'Trilha completa' : `${done} de ${total} concluídos`;

    const nextButton = $('.progress-arrow', card);
    if (nextButton) {
      const nextTask = state.find((item) => !item.done)?.label;
      nextButton.innerHTML = `${complete ? 'Revisar trilha' : `Continuar: ${nextTask}`} <b>→</b>`;
    }
  }

  function openTrail(id) {
    const trail = trailConfig[id];
    const state = trailState[id];
    if (!trail || !state) return;

    const { done, total } = progressFor(id);
    const checklist = state.map((task, index) => `
      <label class="demo-check-item">
        <input type="checkbox" data-task-index="${index}" ${task.done ? 'checked' : ''} />
        <span>${task.label}</span>
      </label>`).join('');

    openModal({
      title: trail.title,
      description: 'Marque etapas para experimentar o fluxo. O progresso fica só nesta sessão de demonstração.',
      content: `<div class="trail-summary"><strong>${done}/${total}</strong><span>etapas concluídas</span><span class="trail-meter"><i style="width:${Math.round((done / total) * 100)}%"></i></span></div><div class="demo-checklist">${checklist}</div><p class="demo-note">Estado temporário: nada será salvo ao sair ou recarregar.</p>`,
      actions: [{
        label: 'Concluir simulação',
        primary: true,
        onClick: () => {
          closeModal();
          showToast('Progresso atualizado nesta demonstração.');
        }
      }]
    });

    $$('[data-task-index]', modalContent).forEach((input) => {
      input.addEventListener('change', () => {
        state[Number(input.dataset.taskIndex)].done = input.checked;
        const current = progressFor(id);
        const summary = $('.trail-summary', modalContent);
        $('strong', summary).textContent = `${current.done}/${current.total}`;
        $('.trail-meter i', summary).style.width = `${Math.round((current.done / current.total) * 100)}%`;
        updateTrailCard(id);
      });
    });
  }

  function showSectionDemo(label) {
    const samples = {
      'Métricas': ['Visitas este mês', '1.284', 'Pedidos simulados', '38'],
      'Estoque': ['Produtos cadastrados', '126', 'Atenção ao estoque', '4 itens'],
      'Vendas': ['Vendas de exemplo', 'R$ 8.420', 'Pedidos no período', '38'],
      'Clientes': ['Clientes de exemplo', '342', 'Novos neste mês', '27'],
      'Indique e ganhe': ['Convites enviados', '12', 'Recompensas simuladas', '3'],
      'Ajuda': ['Central de ajuda', 'Artigos e orientações', 'Suporte', 'Somente demonstração']
    };
    const stats = samples[label] || ['Área demonstrativa', 'Prévia local', 'Integrações', 'Desativadas'];
    openModal({
      title: label,
      description: `Esta tela é uma prévia interativa de ${label.toLowerCase()}; não consulta dados de uma loja real.`,
      content: `<div class="demo-stat-grid"><div><span>${stats[0]}</span><strong>${stats[1]}</strong></div><div><span>${stats[2]}</span><strong>${stats[3]}</strong></div></div><p class="demo-note">Números e estados fictícios para demonstrar a navegação do painel.</p>`
    });
  }

  function openStorePreview() {
    openModal({
      title: 'Prévia da loja',
      description: 'Uma vitrine de exemplo aberta dentro do painel. Nenhuma página externa foi acessada.',
      content: `<article class="store-demo-card"><div class="store-demo-banner"><img src="./assets/images/reference-cover.png" alt="Capa de demonstração do catálogo" /></div><span class="demo-tag">VITRINE DE DEMONSTRAÇÃO</span><h3>Severo Moda Homem</h3><p>Moda masculina para todos os momentos.</p><div class="store-demo-products"><span>Novidades</span><span>Mais vendidos</span><span>Ver catálogo</span></div><button type="button" class="store-demo-cta" data-demo-feedback="A vitrine está sendo exibida apenas como demonstração.">Explorar produtos <b>→</b></button></article>`,
      actions: [{ label: 'Voltar ao painel', primary: true, onClick: closeModal }]
    });
  }

  function openSharePreview() {
    openModal({
      title: 'Compartilhar catálogo',
      description: 'Mensagem de exemplo pronta para uma prévia. Nada será enviado pelo WhatsApp.',
      content: '<div class="share-demo-message"><strong>Severo Moda Homem</strong><p>Confira o catálogo da nossa loja e conheça as novidades.</p><span>https://severomodahomem.dhz.dev/</span></div><p class="demo-note">Este botão não abre o WhatsApp nem envia mensagens.</p>',
      actions: [{
        label: 'Simular compartilhamento',
        primary: true,
        onClick: () => {
          closeModal();
          showToast('Compartilhamento simulado. Nenhuma mensagem foi enviada.');
        }
      }]
    });
  }

  function drawDemoQr(canvas) {
    const context = canvas.getContext('2d');
    if (!context) return;
    const cells = 29;
    const cell = 6;
    const quiet = 10;
    canvas.width = cells * cell + quiet * 2;
    canvas.height = canvas.width;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#151812';

    const finders = [[0, 0], [cells - 7, 0], [0, cells - 7]];
    const inFinder = (x, y) => finders.some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
    finders.forEach(([fx, fy]) => {
      context.fillRect(quiet + fx * cell, quiet + fy * cell, 7 * cell, 7 * cell);
      context.fillStyle = '#fff';
      context.fillRect(quiet + (fx + 1) * cell, quiet + (fy + 1) * cell, 5 * cell, 5 * cell);
      context.fillStyle = '#151812';
      context.fillRect(quiet + (fx + 2) * cell, quiet + (fy + 2) * cell, 3 * cell, 3 * cell);
    });

    for (let y = 0; y < cells; y += 1) {
      for (let x = 0; x < cells; x += 1) {
        if (inFinder(x, y)) continue;
        const pattern = (x * 17 + y * 31 + x * y * 7 + (x + y) * 11) % 13;
        if (pattern < 6) context.fillRect(quiet + x * cell, quiet + y * cell, cell, cell);
      }
    }
  }

  function openQrPreview() {
    openModal({
      title: 'QR Code do catálogo',
      description: 'Amostra visual do recurso de QR Code.',
      content: '<div class="qr-demo-wrap"><canvas class="qr-demo" aria-label="Padrão visual de QR Code demonstrativo"></canvas><p>QR de demonstração<br /><strong>Não aponta para um endereço real</strong></p></div><p class="demo-note">Este padrão é decorativo e não pode ser usado para acessar uma loja.</p>'
    });
    requestAnimationFrame(() => drawDemoQr($('.qr-demo', modalContent)));
  }

  function openExportPreview(format) {
    const label = format.toUpperCase();
    openModal({
      title: `Exportar ${label}`,
      description: 'Prévia local da ação de exportação.',
      content: `<div class="export-demo"><span class="export-file-icon">${label}</span><div><strong>Catálogo Severo Moda Homem</strong><p>Resumo de exemplo · ${label}</p></div></div><p class="demo-note">Nenhum arquivo será criado ou baixado nesta simulação.</p>`,
      actions: [{
        label: 'Simular exportação',
        primary: true,
        onClick: () => {
          closeModal();
          showToast(`Exportação ${label} simulada. Nenhum arquivo foi gerado.`);
        }
      }]
    });
  }

  function openPublishPreview() {
    openModal({
      title: 'Publicar loja',
      description: 'Confirme para ver o estado de sucesso simulado. A loja não será publicada de verdade.',
      content: '<div class="publish-demo-status"><span class="demo-status-dot"></span><div><strong>Pronta para a demonstração</strong><p>Esta ação não envia nem publica conteúdo.</p></div></div>',
      actions: [
        { label: 'Cancelar', onClick: closeModal },
        {
          label: 'Simular publicação',
          primary: true,
          onClick: () => {
            closeModal();
            showToast('Publicação simulada. Nada foi enviado ou publicado.');
          }
        }
      ]
    });
  }

  function openCoverEditor() {
    openModal({
      title: 'Editar capa',
      description: 'Escolha uma imagem para ver como ela ficaria. A prévia é temporária e não será enviada.',
      content: `<div class="cover-editor"><img class="cover-editor-preview" src="${originalCover}" alt="Prévia local da capa" /><label class="modal-button upload-button">Escolher imagem<input class="cover-file-input" type="file" accept="image/*" /></label><button type="button" class="cover-reset-button">Restaurar imagem original</button></div><p class="demo-note">A imagem fica apenas nesta prévia, no navegador.</p>`
    });

    const fileInput = $('.cover-file-input', modalContent);
    const preview = $('.cover-editor-preview', modalContent);
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file || !file.type.startsWith('image/')) return;
      if (temporaryCoverUrl) URL.revokeObjectURL(temporaryCoverUrl);
      temporaryCoverUrl = URL.createObjectURL(file);
      preview.src = temporaryCoverUrl;
      coverImage.src = temporaryCoverUrl;
      showToast('Prévia da capa alterada só nesta sessão.');
    });

    $('.cover-reset-button', modalContent).addEventListener('click', () => {
      if (temporaryCoverUrl) URL.revokeObjectURL(temporaryCoverUrl);
      temporaryCoverUrl = '';
      preview.src = originalCover;
      coverImage.src = originalCover;
      fileInput.value = '';
      showToast('Capa original restaurada na demonstração.');
    });
  }

  const menuToggle = $('#menu-toggle');
  const getNavMode = () => {
    if (window.matchMedia('(max-width: 640px)').matches) return 'mobile';
    if (window.matchMedia('(max-width: 900px)').matches) return 'tablet';
    return 'desktop';
  };
  let navMode = getNavMode();
  let mobileMenuCloseTimer;
  const syncMenuExpanded = () => {
    const expanded = navMode === 'mobile'
      ? document.body.classList.contains('mobile-menu-open')
      : navMode === 'tablet'
        ? document.body.classList.contains('sidebar-expanded')
        : !document.body.classList.contains('sidebar-collapsed');
    menuToggle.setAttribute('aria-expanded', String(expanded));
  };
  const closeNavigation = () => {
    window.clearTimeout(mobileMenuCloseTimer);
    if (navMode === 'mobile' && document.body.classList.contains('mobile-menu-open')) {
      document.body.classList.remove('mobile-menu-open');
      document.body.classList.add('mobile-menu-closing');
      syncMenuExpanded();
      mobileMenuCloseTimer = window.setTimeout(() => {
        document.body.classList.remove('mobile-menu-closing');
      }, 180);
      return;
    }
    document.body.classList.remove('mobile-menu-open', 'mobile-menu-closing', 'sidebar-expanded');
    syncMenuExpanded();
  };
  syncMenuExpanded();

  menuToggle.addEventListener('click', () => {
    if (navMode === 'mobile') {
      if (document.body.classList.contains('mobile-menu-open')) closeNavigation();
      else {
        window.clearTimeout(mobileMenuCloseTimer);
        document.body.classList.remove('mobile-menu-closing');
        document.body.classList.add('mobile-menu-open');
      }
    }
    else if (navMode === 'tablet') document.body.classList.toggle('sidebar-expanded');
    else document.body.classList.toggle('sidebar-collapsed');
    syncMenuExpanded();
  });

  window.addEventListener('resize', () => {
    const nextMode = getNavMode();
    if (nextMode !== navMode) {
      window.clearTimeout(mobileMenuCloseTimer);
      document.body.classList.remove('mobile-menu-open', 'mobile-menu-closing', 'sidebar-expanded');
      navMode = nextMode;
    }
    syncMenuExpanded();
  });

  const homeContent = $('.dashboard-content');
  const pageView = document.createElement('section');
  pageView.id = 'section-page';
  pageView.className = 'dashboard-content section-page';
  pageView.hidden = true;
  $('.main-column').append(pageView);

  const pageData = {
    'Métricas': {
      eyebrow:'Desempenho da loja', title:'Métricas', description:'Acompanhe o movimento da sua vitrine e entenda o que merece atenção.',
      body:`<div class="page-stat-grid">
        <article class="page-stat"><span>Visitas no período</span><strong>1.284</strong><small class="trend up">↑ 12,8% em relação ao mês anterior</small></article>
        <article class="page-stat"><span>Visualizações de produtos</span><strong>3.642</strong><small class="trend up">↑ 8,4% em relação ao mês anterior</small></article>
        <article class="page-stat"><span>Cliques no WhatsApp</span><strong>186</strong><small class="trend up">↑ 5,2% em relação ao mês anterior</small></article>
        <article class="page-stat"><span>Conversão estimada</span><strong>2,96%</strong><small class="trend neutral">• Dentro da média da loja</small></article>
      </div>
      <div class="page-grid-two"><article class="page-panel"><div class="panel-heading"><div><h2>Visitas ao longo do mês</h2><p>Volume diário de acessos à vitrine</p></div><span class="panel-chip">Últimos 30 dias</span></div><div class="metric-bars">${[38,52,45,68,56,74,62,84,71,92,66,78,58,88,73,96,82,68,91,76,100,85,72,94,81,65,89,77].map((v,i)=>`<div class="metric-bar-column"><i style="height:${v}%"></i><span>${i%4===0?i+1:''}</span></div>`).join('')}</div><div class="chart-legend"><i></i> Visitas registradas (dados ilustrativos)</div></article>
      <article class="page-panel"><div class="panel-heading"><div><h2>Origem dos acessos</h2><p>Como as pessoas chegam à loja</p></div></div><div class="source-list"><div><span>WhatsApp</span><strong>48%</strong><i><b style="width:48%"></b></i></div><div><span>Instagram</span><strong>31%</strong><i><b style="width:31%"></b></i></div><div><span>Acesso direto</span><strong>14%</strong><i><b style="width:14%"></b></i></div><div><span>Outros</span><strong>7%</strong><i><b style="width:7%"></b></i></div></div></article></div>`
    },
    'Estoque': {
      eyebrow:'Catálogo e disponibilidade',title:'Estoque',description:'Consulte os produtos cadastrados e identifique o que precisa de reposição.',
      body:`<div class="page-toolbar"><label class="page-search"><span>⌕</span><input data-filter="stock-table" placeholder="Buscar produto ou SKU" /></label><button class="page-button primary" data-page-action="new-stock">＋ Adicionar produto</button></div>
      <div class="page-stat-grid compact"><article class="page-stat"><span>Produtos cadastrados</span><strong>126</strong></article><article class="page-stat"><span>Disponíveis</span><strong>118</strong></article><article class="page-stat"><span>Estoque baixo</span><strong class="warning-text">4</strong></article><article class="page-stat"><span>Sem estoque</span><strong>4</strong></article></div>
      <article class="page-panel table-panel"><div class="panel-heading"><div><h2>Produtos em estoque</h2><p>Posição ilustrativa do catálogo</p></div><span class="panel-chip">Atualizado agora</span></div><div class="table-scroll"><table class="data-table" id="stock-table"><thead><tr><th>Produto</th><th>SKU</th><th>Categoria</th><th>Disponível</th><th>Status</th><th></th></tr></thead><tbody>
      ${[['Camisa Oxford Slim','CAM-021','Camisas','18','Disponível'],['Calça chino bege','CAL-014','Calças','3','Estoque baixo'],['Polo clássica marinho','POL-008','Polos','12','Disponível'],['Jaqueta casual','JAQ-003','Jaquetas','0','Sem estoque'],['Bermuda sarja','BER-011','Bermudas','2','Estoque baixo'],['Camiseta básica premium','CAM-033','Camisetas','24','Disponível']].map(r=>`<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]} un.</td><td><span class="status-pill ${r[4]==='Disponível'?'success':r[4]==='Estoque baixo'?'warning':'muted'}">${r[4]}</span></td><td><button class="table-action" data-page-action="edit-stock">Editar</button></td></tr>`).join('')}
      </tbody></table></div></article>`
    },
    'Vendas': {
      eyebrow:'Pedidos e faturamento',title:'Vendas',description:'Visualize os pedidos recebidos e acompanhe a evolução das vendas da loja.',
      body:`<div class="page-stat-grid"><article class="page-stat"><span>Vendas no mês</span><strong>R$ 8.420,00</strong><small class="trend up">↑ 9,6% no período</small></article><article class="page-stat"><span>Pedidos recebidos</span><strong>38</strong><small class="trend up">↑ 6 novos pedidos</small></article><article class="page-stat"><span>Ticket médio</span><strong>R$ 221,58</strong><small class="trend neutral">• Média do período</small></article><article class="page-stat"><span>Aguardando atendimento</span><strong>5</strong><small class="trend neutral">• Pedidos pendentes</small></article></div>
      <div class="page-toolbar"><label class="page-search"><span>⌕</span><input data-filter="sales-table" placeholder="Buscar pedido ou cliente" /></label><select class="page-select" data-table-status="sales-table"><option value="">Todos os status</option><option>Pago</option><option>Aguardando</option><option>Enviado</option></select></div>
      <article class="page-panel table-panel"><div class="panel-heading"><div><h2>Pedidos recentes</h2><p>Histórico de vendas demonstrativo</p></div><button class="page-button" data-page-action="export-sales">Exportar relatório</button></div><div class="table-scroll"><table class="data-table" id="sales-table"><thead><tr><th>Pedido</th><th>Cliente</th><th>Data</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>${[['#DHZ-1048','Lucas Almeida','17/12/2026','R$ 289,90','Pago'],['#DHZ-1047','Mariana Costa','16/12/2026','R$ 159,90','Aguardando'],['#DHZ-1046','Pedro Santos','16/12/2026','R$ 349,80','Enviado'],['#DHZ-1045','Rafael Lima','15/12/2026','R$ 219,90','Pago'],['#DHZ-1044','Bruno Oliveira','14/12/2026','R$ 179,90','Aguardando']].map(r=>`<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td><span class="status-pill ${r[4]==='Pago'?'success':r[4]==='Enviado'?'info':'warning'}">${r[4]}</span></td><td><button class="table-action" data-page-action="view-order">Detalhes</button></td></tr>`).join('')}</tbody></table></div></article>`
    },
    'Clientes': {
      eyebrow:'Relacionamento',title:'Clientes',description:'Conheça quem compra na sua loja e mantenha seus contatos organizados.',
      body:`<div class="page-stat-grid"><article class="page-stat"><span>Total de clientes</span><strong>342</strong></article><article class="page-stat"><span>Novos neste mês</span><strong>27</strong><small class="trend up">↑ 14% no período</small></article><article class="page-stat"><span>Clientes recorrentes</span><strong>86</strong></article><article class="page-stat"><span>Compraram recentemente</span><strong>54</strong></article></div>
      <div class="page-toolbar"><label class="page-search"><span>⌕</span><input data-filter="clients-table" placeholder="Buscar nome, e-mail ou telefone" /></label><button class="page-button" data-page-action="export-clients">Exportar contatos</button></div>
      <article class="page-panel table-panel"><div class="panel-heading"><div><h2>Base de clientes</h2><p>Contatos de exemplo para visualização</p></div></div><div class="table-scroll"><table class="data-table" id="clients-table"><thead><tr><th>Cliente</th><th>E-mail</th><th>Telefone</th><th>Pedidos</th><th>Última compra</th><th></th></tr></thead><tbody>${[['Lucas Almeida','lucas@email.com','(11) 99912-3456','4','17/12/2026'],['Mariana Costa','mariana@email.com','(11) 99876-5432','2','16/12/2026'],['Pedro Santos','pedro@email.com','(21) 99123-4567','7','16/12/2026'],['Rafael Lima','rafael@email.com','(31) 98765-4321','1','15/12/2026'],['Bruno Oliveira','bruno@email.com','(41) 99654-3210','3','14/12/2026']].map(r=>`<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td><button class="table-action" data-page-action="view-client">Ver perfil</button></td></tr>`).join('')}</tbody></table></div></article>`
    },
    'Dados do Negócio': {
      eyebrow:'Identidade da loja',title:'Dados do Negócio',description:'Mantenha as informações principais que aparecem para quem visita sua loja.',
      body:`<form class="page-panel settings-form" data-demo-form><div class="panel-heading"><div><h2>Informações comerciais</h2><p>Dados de identificação e contato</p></div><span class="status-pill success">7 de 7 preenchidos</span></div><div class="form-grid"><label>Nome da loja<input value="Severo Moda Homem" /></label><label>Categoria<select><option>Moda masculina</option><option>Moda feminina</option><option>Calçados</option></select></label><label class="span-two">Descrição da loja<textarea rows="3">Moda masculina para todos os momentos. Qualidade, estilo e praticidade para o seu dia a dia.</textarea></label><label>CNPJ<input value="12.345.678/0001-90" /></label><label>Telefone / WhatsApp<input value="(11) 99999-0000" /></label><label class="span-two">Endereço comercial<input value="Rua das Palmeiras, 120 — São Paulo, SP" /></label><label>E-mail de contato<input type="email" value="contato@severomodahomem.com.br" /></label><label>Horário de atendimento<input value="Seg. a sex., 9h às 18h" /></label></div><div class="form-footer"><span>Informações de demonstração; alterações não são persistidas.</span><button class="page-button primary" type="submit">Salvar alterações</button></div></form>`
    },
    'Personalizar visual': {
      eyebrow:'Identidade visual',title:'Personalizar visual',description:'Ajuste a aparência da vitrine para refletir a identidade da sua marca.',
      body:`<div class="page-grid-two"><article class="page-panel settings-form"><div class="panel-heading"><div><h2>Elementos da marca</h2><p>Logo, cores e apresentação</p></div></div><div class="brand-preview"><div class="brand-preview-mark">S</div><div><strong>Severo Moda Homem</strong><span>Prévia da identidade da loja</span></div></div><div class="form-grid single"><label>Nome exibido<input value="Severo Moda Homem" /></label><label>Cor principal<div class="color-field"><input type="color" value="#26352a" /><span>#26352A</span></div></label><label>Cor de destaque<div class="color-field"><input type="color" value="#d6f452" /><span>#D6F452</span></div></label><label>Estilo dos botões<select><option>Arredondado</option><option>Quadrado</option></select></label></div><button class="page-button primary" data-page-action="save-visual">Aplicar visualização</button></article><article class="page-panel"><div class="panel-heading"><div><h2>Prévia da vitrine</h2><p>Como a identidade pode aparecer</p></div><span class="panel-chip">Prévia</span></div><div class="visual-store-preview"><div class="visual-preview-header"><b>SEVERO</b><span>☰</span></div><div class="visual-preview-hero"><span>ESTILO PARA TODO DIA</span><strong>Vista sua melhor versão.</strong><small>Conheça a coleção</small></div><div class="visual-preview-products"><i></i><i></i><i></i></div></div></article></div>`
    },
    'Configurar Loja': {
      eyebrow:'Operação da vitrine',title:'Configurar Loja',description:'Defina como a loja recebe pedidos, atende clientes e apresenta suas condições.',
      body:`<div class="page-panel settings-form"><div class="panel-heading"><div><h2>Preferências da loja</h2><p>Configurações de funcionamento</p></div><span class="panel-chip">3 de 9 configuradas</span></div><div class="setting-list">${[['Formas de pagamento','Pix, cartão e dinheiro','Ativo'],['Opções de entrega','Retirada e entrega local','Ativo'],['Endereço na web','severomodahomem.dhz.dev','Ativo'],['Busca de produtos','Permitir busca no catálogo','Configurar'],['Atendimento','Horários e canais de contato','Configurar'],['Política de troca','Prazos e condições','Configurar'],['Privacidade','Aviso de privacidade','Configurar'],['Notificações','Alertas de novos pedidos','Configurar'],['Revisão final','Conferir publicação da loja','Pendente']].map((r,i)=>`<div class="setting-row"><div class="setting-number">${String(i+1).padStart(2,'0')}</div><div><strong>${r[0]}</strong><span>${r[1]}</span></div><span class="status-pill ${r[2]==='Ativo'?'success':'muted'}">${r[2]}</span><button class="table-action" data-page-action="configure-setting">Configurar →</button></div>`).join('')}</div></div>`
    },
    'Indique e ganhe': {
      eyebrow:'Programa de indicação',title:'Indique e ganhe',description:'Convide outras lojas para conhecer a plataforma e acompanhe suas indicações.',
      body:`<div class="referral-hero"><div><span class="referral-kicker">PROGRAMA DE INDICAÇÃO</span><h2>Compartilhe. Indique. Cresça junto.</h2><p>Convide empreendedores para conhecer a plataforma. Esta área é uma prévia do programa.</p><button class="page-button primary" data-page-action="copy-referral">Copiar meu link</button></div><div class="referral-gift">✳</div></div><div class="page-stat-grid"><article class="page-stat"><span>Convites enviados</span><strong>12</strong></article><article class="page-stat"><span>Cadastros realizados</span><strong>3</strong></article><article class="page-stat"><span>Indicações qualificadas</span><strong>2</strong></article><article class="page-stat"><span>Recompensas disponíveis</span><strong>1</strong></article></div><article class="page-panel"><div class="panel-heading"><div><h2>Suas indicações</h2><p>Acompanhamento ilustrativo</p></div></div><div class="referral-steps"><div><i>1</i><strong>Compartilhe seu convite</strong><span>Envie seu link para outros lojistas.</span></div><div><i>2</i><strong>Seu indicado se cadastra</strong><span>Acompanhe o cadastro pela plataforma.</span></div><div><i>3</i><strong>Acompanhe sua recompensa</strong><span>Consulte as condições do programa.</span></div></div></article>`
    },
    'Ajuda': {
      eyebrow:'Central de suporte',title:'Ajuda',description:'Encontre orientações para configurar sua loja e aproveitar os recursos do catálogo.',
      body:`<div class="help-search"><span>⌕</span><input placeholder="Como podemos ajudar?" data-help-search /></div><div class="page-grid-two"><article class="page-panel"><div class="panel-heading"><div><h2>Perguntas frequentes</h2><p>Respostas rápidas para começar</p></div></div><div class="faq-list">${[['Como cadastrar um produto?','Acesse Estoque e use a opção de adicionar produto. Preencha nome, categoria, preço e disponibilidade.'],['Como compartilhar meu catálogo?','Na página Início, copie o endereço da loja ou use a opção de compartilhamento para preparar uma mensagem.'],['Como alterar as informações da loja?','Abra Dados do Negócio, atualize os campos e revise as informações antes de publicar.'],['Como personalizar a vitrine?','Acesse Personalizar visual para ajustar cores, marca e apresentação da página inicial.'],['Como acompanhar os pedidos?','Use a seção Vendas para consultar os pedidos e seus respectivos status.']].map((r,i)=>`<details class="faq-item" data-faq><summary>${r[0]}</summary><p>${r[1]}</p></details>`).join('')}</div></article><article class="page-panel contact-panel"><div class="panel-heading"><div><h2>Precisa de atendimento?</h2><p>Consulte os canais disponíveis</p></div></div><div class="contact-option"><span>✉</span><div><strong>E-mail de suporte</strong><small>suporte@dhz.dev</small></div></div><div class="contact-option"><span>◷</span><div><strong>Horário de atendimento</strong><small>Segunda a sexta, das 9h às 18h</small></div></div><p class="demo-note">Canais ilustrativos; nenhum contato será iniciado por esta demonstração.</p></article></div>`
    }
  };

  function renderPage(label) {
    const data = pageData[label];
    if (!data) return;
    homeContent.hidden = true;
    pageView.hidden = false;
    pageView.innerHTML = `<div class="section-page-heading"><div><span class="page-eyebrow">${data.eyebrow}</span><h1>${data.title}</h1><p>${data.description}</p></div><span class="demo-mode-label">MODO DEMONSTRAÇÃO</span></div>${data.body}<p class="page-disclaimer">Os dados desta tela são ilustrativos. Nenhuma alteração é enviada ou salva em um sistema externo.</p>`;
    window.scrollTo({top:0,behavior:'smooth'});
  }

  $$('.nav-item').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const label = $('span', link)?.textContent.trim() || 'Início';
      $$('.nav-item').forEach((item) => {
        item.classList.toggle('active', item === link);
        if (item === link) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
      });
      $('.current-page').textContent = label;
      closeNavigation();
      if (label === 'Início') {
        pageView.hidden = true;
        homeContent.hidden = false;
        history.replaceState(null, '', '#inicio');
        window.scrollTo({top:0,behavior:'smooth'});
      } else {
        renderPage(label);
        history.replaceState(null, '', '#' + link.getAttribute('href').slice(1));
      }
    });
  });

  pageView.addEventListener('submit', (event) => {
    if (!event.target.matches('[data-demo-form]')) return;
    event.preventDefault();
    showToast('Alterações simuladas. Nenhum dado foi persistido.');
  });
  pageView.addEventListener('input', (event) => {
    const targetId = event.target.dataset.filter;
    if (targetId) {
      const query = event.target.value.toLocaleLowerCase('pt-BR');
      const table = document.getElementById(targetId);
      table?.querySelectorAll('tbody tr').forEach(row => row.hidden = !row.textContent.toLocaleLowerCase('pt-BR').includes(query));
    }
    if (event.target.matches('[data-help-search]')) {
      const query = event.target.value.toLocaleLowerCase('pt-BR');
      pageView.querySelectorAll('[data-faq]').forEach(item => item.hidden = !item.textContent.toLocaleLowerCase('pt-BR').includes(query));
    }
  });
  pageView.addEventListener('change', (event) => {
    const tableId = event.target.dataset.tableStatus;
    if (tableId) {
      const status = event.target.value;
      document.getElementById(tableId)?.querySelectorAll('tbody tr').forEach(row => row.hidden = !!status && !row.textContent.includes(status));
    }
  });
  pageView.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page-action]');
    if (!button) return;
    const action = button.dataset.pageAction;
    const messages = {
      'new-stock':'O formulário de cadastro de produto será conectado na próxima etapa.',
      'edit-stock':'Edição de produto disponível apenas como demonstração.',
      'view-order':'Detalhes do pedido exibidos em modo demonstrativo.',
      'view-client':'Perfil do cliente exibido em modo demonstrativo.',
      'export-sales':'Relatório de vendas preparado apenas para demonstração.',
      'export-clients':'Exportação de contatos simulada.',
      'save-visual':'Prévia visual aplicada nesta sessão.',
      'configure-setting':'Configuração aberta em modo demonstrativo.',
      'copy-referral':'Link de indicação copiado apenas na demonstração.'
    };
    showToast(messages[action] || 'Ação disponível apenas em modo demonstração.');
  });

  $('.hosting-status').addEventListener('click', () => openModal({
    title: 'Hospedagem em aberto',
    description: 'Este é um estado ilustrativo do painel; nenhuma hospedagem foi consultada ou alterada.',
    content: '<div class="publish-demo-status"><span class="demo-status-dot pending"></span><div><strong>Configuração demonstrativa</strong><p>O status não está conectado a uma hospedagem real.</p></div></div>'
  }));

  $('.publish-button').addEventListener('click', openPublishPreview);
  $('.store-button').addEventListener('click', openStorePreview);

  $('.copy-button').addEventListener('click', () => {
    showToast('Ação de copiar simulada. Nenhum link foi enviado.');
  });

  $('.whatsapp-button').addEventListener('click', openSharePreview);
  $('.catalog-actions button[data-action="qr"]').addEventListener('click', openQrPreview);
  $$('.catalog-actions button[data-export]').forEach((button) => {
    button.addEventListener('click', () => openExportPreview(button.dataset.export));
  });

  const cover = $('.catalog-cover');
  cover.addEventListener('click', openCoverEditor);
  cover.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openCoverEditor();
    }
  });

  Object.keys(trailConfig).forEach((id) => updateTrailCard(id));
  $$('[data-trail]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      openTrail(button.dataset.trail);
    });
  });

  $$('.progress-card').forEach((card) => {
    card.addEventListener('click', (event) => {
      if (event.target.closest('button')) return;
      openTrail(card.id);
    });
  });

  $('.modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
    document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeModal();
      closeNavigation();
    }
  });

  modalContent.addEventListener('click', (event) => {
    const feedbackButton = event.target.closest('[data-demo-feedback]');
    if (feedbackButton) showToast(feedbackButton.dataset.demoFeedback);
  });

  document.addEventListener('click', (event) => {
    if (!document.body.classList.contains('mobile-menu-open')) return;
    if (event.target.closest('.sidebar') || event.target.closest('.menu-toggle')) return;
    closeNavigation();
  });
})();
