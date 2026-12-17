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
      content: '<div class="share-demo-message"><strong>Severo Moda Homem</strong><p>Confira o catálogo da nossa loja e conheça as novidades.</p><span>https://severomodahomem.catalogobcommercy.com.br/</span></div><p class="demo-note">Este botão não abre o WhatsApp nem envia mensagens.</p>',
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

  $$('.nav-item').forEach((link) => {
    link.addEventListener('click', (event) => {
      const id = link.getAttribute('href')?.slice(1);
      const target = id && document.getElementById(id);
      $$('.nav-item').forEach((item) => {
        item.classList.toggle('active', item === link);
        if (item === link) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
      });
      $('.current-page').textContent = $('span', link)?.textContent.trim() || 'Início';
      closeNavigation();

      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', `#${id}`);
        return;
      }

      event.preventDefault();
      showSectionDemo($('span', link)?.textContent.trim() || 'Demonstração');
    });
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
