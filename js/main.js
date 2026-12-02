/* ==========================================================================
   Significa — Assessoria Estatística
   JavaScript puro, sem dependências.
   ========================================================================== */

/* ---------- Configuração: troque aqui, num só lugar ---------- */

// [A CONFIRMAR] Número do WhatsApp com DDI 55 + DDD + número, só dígitos.
// Exemplo de formato: '5534999999999'
const WHATSAPP_NUMERO = '[A CONFIRMAR]';

const WHATSAPP_MENSAGEM =
  'Olá! Vim pelo site da Significa e gostaria de um orçamento. Minha pesquisa é sobre…';

// [A CONFIRMAR] Chave de acesso do Web3Forms (gerada em https://web3forms.com).
const WEB3FORMS_CHAVE = '[A CONFIRMAR]';

const WEB3FORMS_URL = 'https://api.web3forms.com/submit';

/* ------------------------------------------------------------------------- */

document.documentElement.classList.remove('no-js');
document.documentElement.classList.add('js');

const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- WhatsApp ---------- */
(function configurarWhatsApp() {
  const numeroValido = /^\d{12,13}$/.test(WHATSAPP_NUMERO);
  if (!numeroValido) {
    // Enquanto o número não for definido, os botões levam ao formulário (link do HTML).
    console.warn('[Significa] WHATSAPP_NUMERO ainda não foi configurado em js/main.js.');
    return;
  }
  const link =
    'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(WHATSAPP_MENSAGEM);

  document.querySelectorAll('[data-whatsapp]').forEach(function (el) {
    el.setAttribute('href', link);
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
  });
})();

/* ---------- Menu hambúrguer ---------- */
(function configurarMenu() {
  const botao = document.querySelector('.menu-botao');
  const menu = document.getElementById('menu-principal');
  if (!botao || !menu) return;

  const rotulo = botao.querySelector('.sr-only');

  function definir(aberto) {
    botao.setAttribute('aria-expanded', String(aberto));
    menu.classList.toggle('is-aberto', aberto);
    if (rotulo) rotulo.textContent = aberto ? 'Fechar menu' : 'Abrir menu';
  }

  botao.addEventListener('click', function () {
    definir(botao.getAttribute('aria-expanded') !== 'true');
  });

  menu.addEventListener('click', function (evento) {
    if (evento.target.closest('a')) definir(false);
  });

  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && botao.getAttribute('aria-expanded') === 'true') {
      definir(false);
      botao.focus();
    }
  });

  document.addEventListener('click', function (evento) {
    if (
      botao.getAttribute('aria-expanded') === 'true' &&
      !menu.contains(evento.target) &&
      !botao.contains(evento.target)
    ) {
      definir(false);
    }
  });

  // Ao passar para a tela larga, o menu volta ao estado normal.
  window.matchMedia('(min-width: 880px)').addEventListener('change', function (e) {
    if (e.matches) definir(false);
  });
})();

/* ---------- Animação ao rolar ---------- */
(function configurarRevelar() {
  if (reduzirMovimento || !('IntersectionObserver' in window)) return;

  const elementos = document.querySelectorAll('[data-revelar]');
  const alturaTela = window.innerHeight;

  const observador = new IntersectionObserver(
    function (entradas) {
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) return;
        const el = entrada.target;
        el.classList.add('revelar-ativo');
        el.classList.remove('revelar-pendente');
        observador.unobserve(el);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );

  elementos.forEach(function (el) {
    // Só esconde o que ainda está abaixo da tela, para não piscar o conteúdo visível.
    if (el.getBoundingClientRect().top > alturaTela) {
      el.classList.add('revelar-pendente');
      observador.observe(el);
    }
  });

  // Garantia: quem chega por um link com âncora (ex.: index.html#orcamento) nunca vê área vazia.
  function revelarVisiveis() {
    document.querySelectorAll('.revelar-pendente').forEach(function (el) {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) {
        el.classList.remove('revelar-pendente');
        observador.unobserve(el);
      }
    });
  }
  window.addEventListener('load', function () { setTimeout(revelarVisiveis, 100); });
  window.addEventListener('hashchange', revelarVisiveis);
})();

/* ---------- Formulário (Web3Forms) ---------- */
(function configurarFormulario() {
  const form = document.getElementById('formulario-orcamento');
  if (!form) return;

  const aviso = form.querySelector('.aviso-envio');
  const botao = form.querySelector('button[type="submit"]');
  const textoBotao = botao.textContent;
  const chaveValida = WEB3FORMS_CHAVE && WEB3FORMS_CHAVE.indexOf('A CONFIRMAR') === -1;

  form.querySelector('input[name="access_key"]').value = chaveValida ? WEB3FORMS_CHAVE : '';

  function mostrar(tipo, texto) {
    aviso.hidden = false;
    aviso.className = 'aviso-envio aviso-envio--' + tipo;
    aviso.textContent = texto;
  }

  const MSG_SUCESSO =
    'Pedido enviado. Obrigado! Você vai receber uma resposta com os próximos passos pelo contato informado.';
  const MSG_ERRO =
    'Não foi possível enviar agora. Tente de novo em alguns minutos ou fale pelo WhatsApp.';

  form.addEventListener('submit', async function (evento) {
    evento.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Honeypot marcado: provavelmente um robô. Finge sucesso e não envia.
    if (form.querySelector('input[name="botcheck"]').checked) {
      form.reset();
      mostrar('sucesso', MSG_SUCESSO);
      return;
    }

    if (!chaveValida) {
      console.warn('[Significa] WEB3FORMS_CHAVE ainda não foi configurada em js/main.js.');
      mostrar('erro', MSG_ERRO);
      return;
    }

    const dados = Object.fromEntries(new FormData(form));
    delete dados.botcheck;

    botao.disabled = true;
    botao.textContent = 'Enviando…';
    aviso.hidden = true;

    try {
      const resposta = await fetch(WEB3FORMS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(dados)
      });
      const resultado = await resposta.json().catch(function () { return {}; });

      if (resposta.ok && resultado.success) {
        form.reset();
        mostrar('sucesso', MSG_SUCESSO);
      } else {
        mostrar('erro', MSG_ERRO);
      }
    } catch (erro) {
      mostrar('erro', MSG_ERRO);
    } finally {
      botao.disabled = false;
      botao.textContent = textoBotao;
    }
  });
})();
