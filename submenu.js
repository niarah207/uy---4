// submenu.js — comportamento do cabeçalho em TODAS as páginas (Updated Yesterday)
//   1) Menu hambúrguer (telas menores)
//   2) Painéis do cabeçalho: seletor de tema (Claro, Escuro, Marrom, Vintage) e
//      botão de acessibilidade (tamanho da letra, contraste, etc.)
//   3) Submenus "Sumário", "Segmentos" e "Explorar" (desktop: hover/clique; mobile: sanfona)
//
// Tudo fica neste arquivo de propósito: o cabeçalho é o mesmo em todo o site e este
// arquivo já é carregado por todas as páginas.

// ----------------------------------------------------------------------
// 1) MENU HAMBÚRGUER
// ----------------------------------------------------------------------
(function () {
    var btn = document.getElementById('btn-hamburguer');
    var menu = document.getElementById('menu-mobile');
    var overlay = document.getElementById('overlay-menu-mobile');
    if (!btn || !menu || !overlay) return;

    function abrirMenu() {
        menu.classList.add('aberto');
        overlay.classList.add('aberto');
        btn.classList.add('ativo');
        btn.setAttribute('aria-expanded', 'true');
        menu.setAttribute('aria-hidden', 'false');
        document.body.classList.add('menu-bloqueado');
    }

    function fecharMenu() {
        menu.classList.remove('aberto');
        overlay.classList.remove('aberto');
        btn.classList.remove('ativo');
        btn.setAttribute('aria-expanded', 'false');
        menu.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('menu-bloqueado');
    }

    btn.addEventListener('click', function () {
        if (menu.classList.contains('aberto')) {
            fecharMenu();
        } else {
            abrirMenu();
        }
    });

    overlay.addEventListener('click', fecharMenu);

    // Fecha ao tocar em um link de verdade (os botões "sanfona" não fecham o menu).
    menu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', fecharMenu);
    });

    document.addEventListener('keydown', function (evento) {
        if (evento.key === 'Escape') fecharMenu();
    });

    window.addEventListener('resize', function () {
        if (window.innerWidth > 992) fecharMenu();
    });
})();

// ----------------------------------------------------------------------
// 2) TEMAS E ACESSIBILIDADE
// As escolhas ficam salvas no navegador (localStorage, sempre dentro de try/catch):
//   - "uy-tema":    claro | escuro | marrom | vintage   (padrão: escuro)
//   - "uy-acessib": JSON com as opções de acessibilidade
// Os dois valores são aplicados em todas as páginas pelo pequeno script do <head>
// (antes de a página aparecer, para não piscar); aqui ficam o comportamento dos
// painéis e a sincronização ao trocar de aba ou voltar para a página.
//
// O <html> sempre recebe data-tema="..." e, nos temas escuros (Escuro e Marrom), a classe
// "tema-escuro". A cada troca de tema é disparado no document o evento "uy:tema"
// (detail: { escuro, tema }) — o scroll-reveal.js escuta esse evento.
// ----------------------------------------------------------------------
(function () {
    var raiz = document.documentElement;

    // ---------- Painéis flutuantes (abrir/fechar, Esc, clique fora, foco) ----------
    var paineis = [];

    function criarPainel(botao, painel, aoAbrir) {
        var api = {};

        api.aberto = function () { return !painel.hidden; };

        api.abrir = function () {
            paineis.forEach(function (p) { if (p !== api) p.fechar(false); });
            painel.hidden = false;
            botao.setAttribute('aria-expanded', 'true');
            if (aoAbrir) aoAbrir();
        };

        api.fechar = function (devolverFoco) {
            if (painel.hidden) return;
            painel.hidden = true;
            botao.setAttribute('aria-expanded', 'false');
            if (devolverFoco) botao.focus();
        };

        botao.addEventListener('click', function (e) {
            e.stopPropagation();
            if (api.aberto()) { api.fechar(false); } else { api.abrir(); }
        });

        // Cliques dentro do painel não contam como "clique fora".
        painel.addEventListener('click', function (e) { e.stopPropagation(); });

        // Esc dentro do painel: fecha e devolve o foco ao botão que o abriu.
        painel.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                e.stopPropagation();
                api.fechar(true);
            }
        });

        // Tab para fora do painel (e do botão) também fecha.
        painel.addEventListener('focusout', function (e) {
            var destino = e.relatedTarget;
            if (destino && !painel.contains(destino) && destino !== botao) api.fechar(false);
        });

        paineis.push(api);
        return api;
    }

    function fecharPaineis() {
        paineis.forEach(function (p) { p.fechar(false); });
    }

    document.addEventListener('click', fecharPaineis);
    // Esc com o foco no botão (ou em qualquer outro lugar) também fecha.
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecharPaineis(); });
    // Abrir o menu hambúrguer fecha os painéis.
    var btnHamb = document.getElementById('btn-hamburguer');
    if (btnHamb) btnHamb.addEventListener('click', fecharPaineis);
    function meta(nome, valor) {
        var m = document.querySelector('meta[name="' + nome + '"]');
        if (!m) {
            m = document.createElement('meta');
            m.name = nome;
            document.head.appendChild(m);
        }
        m.setAttribute('content', valor);
    }

    // ---------- 2a) TEMAS ----------
    var TEMAS = {
        claro:   { nome: 'Claro',   escuro: false, cor: '#F9F5EE' },
        escuro:  { nome: 'Escuro',  escuro: true,  cor: '#2B231D' },
        marrom:  { nome: 'Marrom',  escuro: true,  cor: '#432F22' },
        vintage: { nome: 'Vintage', escuro: false, cor: '#EFE1C4' }
    };
    var ORDEM_TEMAS = ['claro', 'escuro', 'marrom', 'vintage'];

    var botaoTema = document.getElementById('btn-tema');
    var painelTema = document.getElementById('painel-tema');
    var opcoesTema = painelTema ? Array.prototype.slice.call(painelTema.querySelectorAll('[data-tema]')) : [];

    function lerTema() {
        try {
            var salvo = localStorage.getItem('uy-tema');
            if (salvo && TEMAS.hasOwnProperty(salvo)) return salvo;
        } catch (e) {}
        return 'escuro';
    }

    function temaAtual() {
        var t = raiz.getAttribute('data-tema');
        if (t && TEMAS.hasOwnProperty(t)) return t;
        return raiz.classList.contains('tema-escuro') ? 'escuro' : 'claro';
    }

    function aplicarTema(id) {
        var t = TEMAS[id];
        var antes = temaAtual();

        raiz.setAttribute('data-tema', id);
        raiz.classList.toggle('tema-escuro', t.escuro);
        var esquema = t.escuro ? 'dark' : 'only light';
        raiz.style.colorScheme = esquema;
        meta('color-scheme', esquema);
        meta('theme-color', t.cor);

        if (botaoTema) {
            botaoTema.setAttribute('aria-label', 'Escolher tema de cores (atual: ' + t.nome + ')');
        }
        opcoesTema.forEach(function (op) {
            var ativo = op.getAttribute('data-tema') === id;
            op.setAttribute('aria-checked', ativo ? 'true' : 'false');
            op.setAttribute('tabindex', ativo ? '0' : '-1');
        });

        if (antes !== id) {
            document.dispatchEvent(new CustomEvent('uy:tema', { detail: { escuro: t.escuro, tema: id } }));
        }
    }

    function escolherTema(id) {
        aplicarTema(id);
        try { localStorage.setItem('uy-tema', id); } catch (e) {}
    }

    if (botaoTema) {
        aplicarTema(lerTema());

        if (painelTema) {
            var painelDoTema = criarPainel(botaoTema, painelTema, function () {
                var marcado = painelTema.querySelector('[aria-checked="true"]') || opcoesTema[0];
                if (marcado) marcado.focus();
            });

            opcoesTema.forEach(function (op) {
                op.addEventListener('click', function () {
                    escolherTema(op.getAttribute('data-tema'));
                });
            });

            // Teclado no grupo de opções: setas, Home e End movem e escolhem (padrão "radio").
            painelTema.addEventListener('keydown', function (e) {
                var i = opcoesTema.indexOf(document.activeElement);
                if (i === -1) return;
                var novo = -1;
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') novo = (i + 1) % opcoesTema.length;
                else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') novo = (i - 1 + opcoesTema.length) % opcoesTema.length;
                else if (e.key === 'Home') novo = 0;
                else if (e.key === 'End') novo = opcoesTema.length - 1;
                if (novo === -1) return;
                e.preventDefault();
                opcoesTema[novo].focus();
                escolherTema(opcoesTema[novo].getAttribute('data-tema'));
            });
        } else {
            // Cabeçalho antigo (sem o seletor): o botão continua alternando claro/escuro.
            botaoTema.addEventListener('click', function () {
                escolherTema(temaAtual() === 'claro' ? 'escuro' : 'claro');
            });
        }
    }

    // ---------- 2b) ACESSIBILIDADE ----------
    var CHAVE_ACESS = 'uy-acessib';
    var ESCALAS = [0.875, 0.9375, 1, 1.125, 1.25, 1.375, 1.5]; // passos -2 … +4 (0 = padrão)
    var PASSO_MIN = -2, PASSO_MAX = 4;
    var OPCOES = {
        contraste:   { classe: 'a11y-contraste',   nome: 'Alto contraste' },
        espacamento: { classe: 'a11y-espacamento', nome: 'Espaçamento de letras e linhas' },
        dislexia:    { classe: 'a11y-dislexia',    nome: 'Fonte para dislexia' },
        links:       { classe: 'a11y-links',       nome: 'Destaque de links' },
        pausar:      { classe: 'a11y-pausar',      nome: 'Pausar animações' },
        cursor:      { classe: 'a11y-cursor',      nome: 'Cursor ampliado' },
        leitura:     { classe: 'a11y-leitura',     nome: 'Leitura facilitada' }
    };

    var botaoAcess = document.getElementById('btn-acessibilidade');
    var painelAcess = document.getElementById('painel-acessibilidade');
    var estadoAcess = document.getElementById('acess-status');
    var valorFonte = document.getElementById('acess-fonte-valor');
    var prefs = { fonte: 0 };

    function lerPrefs() {
        var p = {};
        try { p = JSON.parse(localStorage.getItem(CHAVE_ACESS) || '{}') || {}; } catch (e) { p = {}; }
        var r = { fonte: parseInt(p.fonte, 10) };
        if (isNaN(r.fonte)) r.fonte = 0;
        r.fonte = Math.max(PASSO_MIN, Math.min(PASSO_MAX, r.fonte));
        Object.keys(OPCOES).forEach(function (k) { r[k] = (p[k] === 1 || p[k] === true) ? 1 : 0; });
        return r;
    }

    function salvarPrefs() {
        var p = {};
        if (prefs.fonte !== 0) p.fonte = prefs.fonte;
        Object.keys(OPCOES).forEach(function (k) { if (prefs[k]) p[k] = 1; });
        try {
            if (Object.keys(p).length) localStorage.setItem(CHAVE_ACESS, JSON.stringify(p));
            else localStorage.removeItem(CHAVE_ACESS);
        } catch (e) {}
    }

    function anunciar(texto) {
        if (!estadoAcess) return;
        // Troca o texto num instante seguinte para o leitor de tela anunciar mesmo se repetir.
        estadoAcess.textContent = '';
        setTimeout(function () { estadoAcess.textContent = texto; }, 30);
    }

    function carregarFonteDislexia() {
        if (document.getElementById('uy-fonte-dislexia')) return;
        var link = document.createElement('link');
        link.id = 'uy-fonte-dislexia';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;700&display=swap';
        document.head.appendChild(link);
    }

    function pausarMidias() {
        Array.prototype.forEach.call(document.querySelectorAll('video, audio'), function (m) {
            try { m.pause(); } catch (e) {}
        });
    }

    function aplicarPrefs() {
        var escala = ESCALAS[prefs.fonte - PASSO_MIN];
        if (prefs.fonte === 0) raiz.style.removeProperty('--uy-escala');
        else raiz.style.setProperty('--uy-escala', String(escala));

        Object.keys(OPCOES).forEach(function (k) {
            raiz.classList.toggle(OPCOES[k].classe, !!prefs[k]);
        });
        if (prefs.dislexia) carregarFonteDislexia();
        if (prefs.pausar) pausarMidias();

        if (valorFonte) valorFonte.textContent = Math.round(escala * 100) + '%';
        if (painelAcess) {
            Array.prototype.forEach.call(painelAcess.querySelectorAll('[data-opcao]'), function (b) {
                b.setAttribute('aria-pressed', prefs[b.getAttribute('data-opcao')] ? 'true' : 'false');
            });
            var menos = painelAcess.querySelector('[data-acess="diminuir"]');
            var mais = painelAcess.querySelector('[data-acess="aumentar"]');
            if (menos) menos.setAttribute('aria-disabled', prefs.fonte <= PASSO_MIN ? 'true' : 'false');
            if (mais) mais.setAttribute('aria-disabled', prefs.fonte >= PASSO_MAX ? 'true' : 'false');
        }
        ajustarCabecalho();
    }

    // Cabeçalho compacto: só quando a letra foi aumentada e o cabeçalho de desktop deixou de caber.
    function ajustarCabecalho() {
        var cab = document.querySelector('.cabecalho');
        if (!cab) return;
        raiz.classList.remove('a11y-cabecalho-compacto');
        if (prefs.fonte <= 0 || window.innerWidth <= 992) return;
        raiz.classList.add('a11y-medindo');
        var naoCabe = cab.scrollWidth > cab.clientWidth + 1;
        raiz.classList.remove('a11y-medindo');
        if (naoCabe) raiz.classList.add('a11y-cabecalho-compacto');
    }

    var quadroAjuste = 0;
    window.addEventListener('resize', function () {
        if (quadroAjuste) cancelAnimationFrame(quadroAjuste);
        quadroAjuste = requestAnimationFrame(function () { quadroAjuste = 0; ajustarCabecalho(); });
    });
    window.addEventListener('load', ajustarCabecalho);

    prefs = lerPrefs();
    aplicarPrefs();

    if (botaoAcess && painelAcess) {
        criarPainel(botaoAcess, painelAcess, function () { painelAcess.focus(); });

        painelAcess.addEventListener('click', function (e) {
            var alvo = e.target.closest ? e.target.closest('button') : null;
            if (!alvo || !painelAcess.contains(alvo)) return;

            var acao = alvo.getAttribute('data-acess');
            var opcao = alvo.getAttribute('data-opcao');

            if (opcao && OPCOES.hasOwnProperty(opcao)) {
                prefs[opcao] = prefs[opcao] ? 0 : 1;
                aplicarPrefs();
                salvarPrefs();
                anunciar(OPCOES[opcao].nome + (prefs[opcao] ? ' ativado' : ' desativado'));
                return;
            }

            if (acao === 'aumentar' || acao === 'diminuir') {
                if (alvo.getAttribute('aria-disabled') === 'true') return;
                prefs.fonte += acao === 'aumentar' ? 1 : -1;
                aplicarPrefs();
                salvarPrefs();
                anunciar('Tamanho da letra: ' + Math.round(ESCALAS[prefs.fonte - PASSO_MIN] * 100) + '%');
            } else if (acao === 'padrao') {
                prefs.fonte = 0;
                aplicarPrefs();
                salvarPrefs();
                anunciar('Tamanho da letra restaurado: 100%');
            } else if (acao === 'restaurar') {
                prefs = { fonte: 0 };
                Object.keys(OPCOES).forEach(function (k) { prefs[k] = 0; });
                aplicarPrefs();
                salvarPrefs();
                anunciar('Todas as opções de acessibilidade foram restauradas ao padrão');
            } else if (acao === 'fechar') {
                fecharPaineis();
                botaoAcess.focus();
            }
        });
    }

    // Mantém tema e preferências sincronizados ao voltar para a página (botão "voltar") ou entre abas.
    window.addEventListener('pageshow', function () {
        if (botaoTema) aplicarTema(lerTema());
        prefs = lerPrefs();
        aplicarPrefs();
    });
    window.addEventListener('storage', function (e) {
        if (e.key === 'uy-tema' && botaoTema) aplicarTema(lerTema());
        if (e.key === CHAVE_ACESS) { prefs = lerPrefs(); aplicarPrefs(); }
    });
})();

// ----------------------------------------------------------------------
// 4) SUBMENUS
// ----------------------------------------------------------------------
(function () {
    var itens = document.querySelectorAll('.item-submenu, .item-submenu-mobile');

    function fechar(item) {
        item.classList.remove('aberto');
        var b = item.querySelector('button');
        if (b) b.setAttribute('aria-expanded', 'false');
    }

    itens.forEach(function (item) {
        var botao = item.querySelector('button');
        if (!botao) return;
        botao.addEventListener('click', function (e) {
            e.stopPropagation();
            var abrir = !item.classList.contains('aberto');
            itens.forEach(fechar);
            if (abrir) {
                item.classList.add('aberto');
                botao.setAttribute('aria-expanded', 'true');
            }
        });
        // No desktop, o hover já abre o submenu; ao tirar o mouse, fecha também o estado por clique.
        if (item.classList.contains('item-submenu')) {
            item.addEventListener('mouseleave', function () { fechar(item); });
        }
    });

    document.addEventListener('click', function () { itens.forEach(fechar); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') itens.forEach(fechar); });

    // Marca a página atual dentro do submenu (e o botão "Explorar" como ativo).
    var atual = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('.submenu a, .submenu-mobile a').forEach(function (a) {
        var alvo = (a.getAttribute('href') || '').split('#')[0].toLowerCase();
        if (alvo && alvo === atual) {
            if ((a.getAttribute('href') || '').indexOf('#') === -1) a.setAttribute('aria-current', 'page');
            var pai = a.closest('.item-submenu, .item-submenu-mobile');
            var b = pai && pai.querySelector('button, a.link-submenu');
            if (b) b.classList.add('ativo');
        }
    });
})();
