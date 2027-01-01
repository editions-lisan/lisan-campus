(function(){var q=new URLSearchParams(location.search),n=(q.get('n')||'').toUpperCase(),c=(q.get('c')||'').toUpperCase();
if(/^3T-S26-\d\d$/.test(n)&&/^[A-Z0-9]{0,8}$/.test(c))location.replace('/#verifier-'+n+(c?'~'+c:''));})();
