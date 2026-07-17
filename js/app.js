/* ==========================================================================
   PRONOSTIX — Router & bootstrap
   ========================================================================== */

const App = (function () {
  const routes = {
    home: Pages.home,
    matches: Pages.matches,
    quickbet: Pages.quickbet,
    auth: Pages.auth,
    account: Pages.account,
    friends: Pages.friends,
    shop: Pages.shop,
    bonus: Pages.bonus,
    faq: Pages.faq,
    legal: Pages.legal,
    admin: Admin.render,
  };

  let currentRoute = 'home';

  function navigate(route) {
    if (!routes[route]) route = 'home';
    currentRoute = route;
    window.location.hash = '#/' + route;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function rerender() { render(); }

  function render() {
    const el = document.getElementById('app');
    routes[currentRoute](el);
    UI.renderTopbar();
    UI.renderBottomNav(currentRoute);
    UI.renderBetslip();
  }

  function routeFromHash() {
    const h = window.location.hash.replace('#/', '');
    return routes[h] ? h : 'home';
  }

  function wireGlobalClicks() {
    document.body.addEventListener('click', (e) => {
      const target = e.target.closest('[data-route]');
      if (target) {
        e.preventDefault();
        navigate(target.dataset.route);
      }
    });
    document.getElementById('betslipFab').addEventListener('click', UI.toggleBetslipPanel);
    window.addEventListener('hashchange', () => { currentRoute = routeFromHash(); render(); });
  }

  function init() {
    Store.load();
    wireGlobalClicks();
    currentRoute = routeFromHash();
    render();
  }

  return { navigate, rerender, init };
})();

document.addEventListener('DOMContentLoaded', App.init);
