// Match the layout requested by the page, including older standalone previews.
module.exports = route => {
  const pathname = new URL(route.request().url()).pathname;
  const file = pathname.split('/').pop() || 'index.html';
  const path = pathname.endsWith('/assets/' + file) ? 'assets/' + file : file;
  return {file, path};
};
