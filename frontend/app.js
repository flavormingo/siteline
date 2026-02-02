(function() {
    var API = localStorage.getItem('siteline_api') || 'https://siteline.pockethost.io';
    var token = localStorage.getItem('siteline_token') || '';
    var sunIcon = '<svg viewBox="0 0 576 512"><path d="M178.2-10.1c7.4-3.1 15.8-2.2 22.5 2.2l87.8 58.2 87.8-58.2c6.7-4.4 15.1-5.2 22.5-2.2S411.4-.5 413 7.3l20.9 103.2 103.2 20.9c7.8 1.6 14.4 7 17.4 14.3s2.2 15.8-2.2 22.5l-58.2 87.8 58.2 87.8c4.4 6.7 5.2 15.1 2.2 22.5s-9.6 12.8-17.4 14.3L433.8 401.4 413 504.7c-1.6 7.8-7 14.4-14.3 17.4s-15.8 2.2-22.5-2.2l-87.8-58.2-87.8 58.2c-6.7 4.4-15.1 5.2-22.5 2.2s-12.8-9.6-14.3-17.4L143 401.4 39.7 380.5c-7.8-1.6-14.4-7-17.4-14.3s-2.2-15.8 2.2-22.5L82.7 256 24.5 168.2c-4.4-6.7-5.2-15.1-2.2-22.5s9.6-12.8 17.4-14.3L143 110.6 163.9 7.3c1.6-7.8 7-14.4 14.3-17.4zM207.6 256a80.4 80.4 0 1 1 160.8 0 80.4 80.4 0 1 1 -160.8 0zm208.8 0a128.4 128.4 0 1 0 -256.8 0 128.4 128.4 0 1 0 256.8 0z"/></svg>';
    var moonIcon = '<svg viewBox="0 0 512 512"><path d="M256 0C114.6 0 0 114.6 0 256S114.6 512 256 512c68.8 0 131.3-27.2 177.3-71.4 7.3-7 9.4-17.9 5.3-27.1s-13.7-14.9-23.8-14.1c-4.9 .4-9.8 .6-14.8 .6-101.6 0-184-82.4-184-184 0-72.1 41.5-134.6 102.1-164.8 9.1-4.5 14.3-14.3 13.1-24.4S322.6 8.5 312.7 6.3C294.4 2.2 275.4 0 256 0z"/></svg>';

    function initTheme() {
        var saved = localStorage.getItem('siteline_theme');
        var theme = saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        document.documentElement.dataset.theme = theme;
        updateThemeIcons(theme);
    }

    function updateThemeIcons(theme) {
        document.querySelectorAll('[data-theme-toggle]').forEach(function(btn) {
            btn.innerHTML = theme === 'dark' ? sunIcon : moonIcon;
        });
    }

    function toggleTheme() {
        var current = document.documentElement.dataset.theme;
        var next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        localStorage.setItem('siteline_theme', next);
        updateThemeIcons(next);
    }

    function api(path, options) {
        options = options || {};
        var headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = token;
        return fetch(API + path, {
            method: options.method || 'GET',
            headers: headers,
            body: options.body ? JSON.stringify(options.body) : undefined
        }).then(function(res) {
            if (res.status === 401) {
                logout();
                return Promise.reject(new Error('unauthorized'));
            }
            return res.json().then(function(data) {
                if (!res.ok) return Promise.reject(data);
                return data;
            });
        });
    }

    function logout() {
        localStorage.removeItem('siteline_token');
        location.href = 'login.html';
    }

    function requireAuth() {
        if (!token) location.href = 'login.html';
    }

    function initLogin() {
        var form = document.querySelector('[data-login]');
        if (!form) return;
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            var data = new FormData(form);
            api('/api/collections/users/auth-with-password', {
                method: 'POST',
                body: {
                    identity: data.get('email'),
                    password: data.get('password')
                }
            }).then(function(res) {
                localStorage.setItem('siteline_token', res.token);
                location.href = 'dashboard.html';
            }).catch(function(err) {
                alert(err.message || 'login failed');
            });
        });
    }

    function initRegister() {
        var form = document.querySelector('[data-register]');
        if (!form) return;
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            var data = new FormData(form);
            if (data.get('password') !== data.get('passwordConfirm')) {
                alert('passwords do not match');
                return;
            }
            api('/api/collections/users/records', {
                method: 'POST',
                body: {
                    email: data.get('email'),
                    password: data.get('password'),
                    passwordConfirm: data.get('passwordConfirm')
                }
            }).then(function() {
                return api('/api/collections/users/auth-with-password', {
                    method: 'POST',
                    body: {
                        identity: data.get('email'),
                        password: data.get('password')
                    }
                });
            }).then(function(res) {
                localStorage.setItem('siteline_token', res.token);
                location.href = 'dashboard.html';
            }).catch(function(err) {
                alert(err.message || 'registration failed');
            });
        });
    }

    function initDashboard() {
        var sitesSection = document.querySelector('[data-sites]');
        if (!sitesSection) return;
        requireAuth();

        var template = document.querySelector('[data-site-template]');
        var dialog = document.querySelector('[data-add-dialog]');
        var empty = document.querySelector('[data-empty]');

        function loadSites() {
            api('/api/collections/sites/records').then(function(res) {
                sitesSection.querySelectorAll('[data-site]').forEach(function(el) {
                    el.remove();
                });
                if (res.items.length === 0) {
                    empty.hidden = false;
                } else {
                    empty.hidden = true;
                    res.items.forEach(function(site) {
                        var clone = template.content.cloneNode(true);
                        clone.querySelector('[data-name]').textContent = site.name;
                        clone.querySelector('[data-domain]').textContent = site.domain;
                        clone.querySelector('[data-view]').href = 'site.html?id=' + site.id;
                        clone.querySelector('[data-delete]').addEventListener('click', function() {
                            if (confirm('delete ' + site.name + '?')) {
                                api('/api/collections/sites/records/' + site.id, { method: 'DELETE' })
                                    .then(loadSites);
                            }
                        });
                        loadSiteStats(site.id, clone);
                        sitesSection.appendChild(clone);
                    });
                }
            });
        }

        function loadSiteStats(siteId, element) {
            var today = new Date().toISOString().split('T')[0];
            api('/api/collections/pageviews/records?filter=' + encodeURIComponent('(site="' + siteId + '" && created>="' + today + '")') + '&perPage=500')
                .then(function(res) {
                    var views = res.items.length;
                    var visitors = new Set(res.items.map(function(v) { return v.visitor_id; })).size;
                    element.querySelector('[data-views]').textContent = views;
                    element.querySelector('[data-visitors]').textContent = visitors;
                });
        }

        loadSites();

        document.querySelector('[data-add-site]').addEventListener('click', function() {
            dialog.showModal();
        });

        dialog.querySelectorAll('[data-close]').forEach(function(btn) {
            btn.addEventListener('click', function() {
                dialog.close();
            });
        });

        dialog.querySelector('[data-submit]').addEventListener('click', function() {
            var form = dialog.querySelector('[data-add-form]');
            var data = new FormData(form);
            api('/api/collections/sites/records', {
                method: 'POST',
                body: {
                    name: data.get('name'),
                    domain: data.get('domain').replace(/^https?:\/\//, '').replace(/\/$/, ''),
                    user: parseToken().id
                }
            }).then(function() {
                dialog.close();
                form.reset();
                loadSites();
            }).catch(function(err) {
                alert(err.message || 'failed to add site');
            });
        });
    }

    function parseToken() {
        if (!token) return {};
        try {
            var payload = token.split('.')[1];
            return JSON.parse(atob(payload));
        } catch (e) {
            return {};
        }
    }

    function initSite() {
        var siteName = document.querySelector('[data-site-name]');
        if (!siteName) return;
        requireAuth();

        var params = new URLSearchParams(location.search);
        var siteId = params.get('id');
        if (!siteId) {
            location.href = 'dashboard.html';
            return;
        }

        var rangeSelect = document.querySelector('[data-range]');
        var chart = document.querySelector('[data-chart]');
        var pagesBody = document.querySelector('[data-pages]');
        var referrersBody = document.querySelector('[data-referrers]');
        var codeEl = document.querySelector('[data-code]');
        var site;

        api('/api/collections/sites/records/' + siteId).then(function(res) {
            site = res;
            siteName.textContent = site.name;
            document.title = site.name + ' - siteline';
            var snippet = '<script src="' + location.origin + '/siteline.js" data-site="' + site.id + '" data-api="' + API + '/api"><\/script>';
            codeEl.textContent = snippet;
            loadStats();
        }).catch(function() {
            location.href = 'dashboard.html';
        });

        function loadStats() {
            var days = parseInt(rangeSelect.value);
            var startDate = new Date();
            startDate.setDate(startDate.getDate() - days);
            var start = startDate.toISOString().split('T')[0];

            api('/api/collections/pageviews/records?filter=' + encodeURIComponent('(site="' + siteId + '" && created>="' + start + '")') + '&perPage=500&sort=-created')
                .then(function(res) {
                    var views = res.items;
                    var totalViews = views.length;
                    var visitors = new Set(views.map(function(v) { return v.visitor_id; })).size;
                    var avgViews = Math.round(totalViews / days);
                    var sessions = {};
                    views.forEach(function(v) {
                        if (!sessions[v.visitor_id]) sessions[v.visitor_id] = 0;
                        sessions[v.visitor_id]++;
                    });
                    var bounces = Object.values(sessions).filter(function(c) { return c === 1; }).length;
                    var bounceRate = visitors > 0 ? Math.round((bounces / visitors) * 100) : 0;

                    document.querySelector('[data-total-views]').textContent = totalViews;
                    document.querySelector('[data-total-visitors]').textContent = visitors;
                    document.querySelector('[data-avg-views]').textContent = avgViews;
                    document.querySelector('[data-bounce-rate]').textContent = bounceRate + '%';

                    var viewsByDay = {};
                    for (var i = 0; i < days; i++) {
                        var d = new Date();
                        d.setDate(d.getDate() - i);
                        viewsByDay[d.toISOString().split('T')[0]] = 0;
                    }
                    views.forEach(function(v) {
                        var day = v.created.split('T')[0];
                        if (viewsByDay[day] !== undefined) viewsByDay[day]++;
                    });

                    var maxViews = Math.max.apply(null, Object.values(viewsByDay)) || 1;
                    chart.innerHTML = '';
                    Object.keys(viewsByDay).sort().forEach(function(day) {
                        var count = viewsByDay[day];
                        var height = Math.max(4, (count / maxViews) * 160);
                        var fig = document.createElement('figure');
                        fig.style.height = height + 'px';
                        var cap = document.createElement('figcaption');
                        cap.textContent = day.slice(5) + ': ' + count;
                        fig.appendChild(cap);
                        chart.appendChild(fig);
                    });

                    var pagesCounts = {};
                    views.forEach(function(v) {
                        var path = v.path || '/';
                        pagesCounts[path] = (pagesCounts[path] || 0) + 1;
                    });
                    var sortedPages = Object.entries(pagesCounts).sort(function(a, b) { return b[1] - a[1]; }).slice(0, 10);
                    pagesBody.innerHTML = '';
                    sortedPages.forEach(function(p) {
                        var tr = document.createElement('tr');
                        var tdPath = document.createElement('td');
                        tdPath.textContent = p[0];
                        var tdCount = document.createElement('td');
                        tdCount.textContent = p[1];
                        tr.appendChild(tdPath);
                        tr.appendChild(tdCount);
                        pagesBody.appendChild(tr);
                    });

                    var refCounts = {};
                    views.forEach(function(v) {
                        var ref = v.referrer || 'direct';
                        refCounts[ref] = (refCounts[ref] || 0) + 1;
                    });
                    var sortedRefs = Object.entries(refCounts).sort(function(a, b) { return b[1] - a[1]; }).slice(0, 10);
                    referrersBody.innerHTML = '';
                    sortedRefs.forEach(function(r) {
                        var tr = document.createElement('tr');
                        var tdRef = document.createElement('td');
                        tdRef.textContent = r[0];
                        var tdCount = document.createElement('td');
                        tdCount.textContent = r[1];
                        tr.appendChild(tdRef);
                        tr.appendChild(tdCount);
                        referrersBody.appendChild(tr);
                    });
                });
        }

        rangeSelect.addEventListener('change', loadStats);

        document.querySelector('[data-copy]').addEventListener('click', function() {
            navigator.clipboard.writeText(codeEl.textContent).then(function() {
                var btn = document.querySelector('[data-copy]');
                var original = btn.innerHTML;
                btn.innerHTML = '<svg viewBox="0 0 448 512"><path d="M434.8 70.1c14.3 10.4 17.5 30.4 7.1 44.7l-256 352c-5.5 7.6-14 12.3-23.4 13.1s-18.5-2.7-25.1-9.3l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l101.5 101.5 234-321.7c10.4-14.3 30.4-17.5 44.7-7.1z"/></svg>copied';
                setTimeout(function() { btn.innerHTML = original; }, 2000);
            });
        });
    }

    function initSettings() {
        var form = document.querySelector('[data-account]');
        if (!form) return;
        requireAuth();

        var user = parseToken();
        document.querySelector('[data-email]').value = user.email || '';

        form.addEventListener('submit', function(e) {
            e.preventDefault();
            var data = new FormData(form);
            if (data.get('password') && data.get('password') !== data.get('passwordConfirm')) {
                alert('passwords do not match');
                return;
            }
            if (!data.get('password')) {
                alert('no changes to save');
                return;
            }
            api('/api/collections/users/records/' + user.id, {
                method: 'PATCH',
                body: {
                    password: data.get('password'),
                    passwordConfirm: data.get('passwordConfirm')
                }
            }).then(function() {
                alert('password updated');
                form.reset();
                document.querySelector('[data-email]').value = user.email || '';
            }).catch(function(err) {
                alert(err.message || 'update failed');
            });
        });

        var deleteBtn = document.querySelector('[data-delete-account]');
        var dialog = document.querySelector('[data-confirm-delete]');

        deleteBtn.addEventListener('click', function() {
            dialog.showModal();
        });

        dialog.querySelectorAll('[data-close]').forEach(function(btn) {
            btn.addEventListener('click', function() {
                dialog.close();
            });
        });

        dialog.querySelector('[data-confirm]').addEventListener('click', function() {
            var input = dialog.querySelector('input');
            if (input.value !== 'delete') {
                alert('please type delete to confirm');
                return;
            }
            api('/api/collections/sites/records?filter=(user="' + user.id + '")').then(function(res) {
                var deletions = res.items.map(function(s) {
                    return api('/api/collections/sites/records/' + s.id, { method: 'DELETE' });
                });
                return Promise.all(deletions);
            }).then(function() {
                return api('/api/collections/users/records/' + user.id, { method: 'DELETE' });
            }).then(function() {
                logout();
            }).catch(function(err) {
                alert(err.message || 'deletion failed');
            });
        });
    }

    function initLogout() {
        document.querySelectorAll('[data-logout]').forEach(function(btn) {
            btn.addEventListener('click', logout);
        });
    }

    function initMenu() {
        var menuBtn = document.querySelector('[data-menu]');
        var aside = document.querySelector('aside');
        if (!menuBtn || !aside) return;
        menuBtn.addEventListener('click', function() {
            aside.toggleAttribute('data-open');
        });
        aside.addEventListener('click', function(e) {
            if (e.target === aside) aside.removeAttribute('data-open');
        });
    }

    document.querySelectorAll('[data-theme-toggle]').forEach(function(btn) {
        btn.addEventListener('click', toggleTheme);
    });

    initTheme();
    initLogin();
    initRegister();
    initDashboard();
    initSite();
    initSettings();
    initLogout();
    initMenu();
})();
