function createEl(tagName, className, text) {
  var element = document.createElement(tagName);
  if (className !== '') {
    element.setAttribute('class', className);
  }
  if (text !== undefined && text !== null) {
    element.textContent = text;
  }
  return element;
}

function clearEl(element) {
  if (element !== null) {
    element.innerHTML = '';
  }
}

function makeLink(href, text, className) {
  var link = createEl('a', className, text);
  link.href = href;
  return link;
}

function isLoggedIn() {
  return getCurrentUserId() > 0;
}

function requireLogin() {
  if (!isLoggedIn()) {
    alert('Bạn cần đăng nhập để sử dụng chức năng này.');
    window.location = 'login.html';
    return false;
  }
  return true;
}

function requireMod() {
  if (!isLoggedIn()) {
    alert('Bạn cần đăng nhập bằng tài khoản kiểm duyệt viên.');
    window.location = 'login.html';
    return false;
  }
  if (!isModerator()) {
    alert('Chỉ kiểm duyệt viên mới được vào trang này.');
    window.location = 'index.html';
    return false;
  }
  return true;
}

function isFriend(a, b) {
  return getFriendStatus(a, b) === 'accepted';
}

function canView(item) {
  if (item === null) {
    return false;
  }
  var owner = item.author;
  if (owner === undefined) {
    owner = item.owner;
  }
  var me = getCurrentUserId();
  if (isModerator()) {
    return true;
  }
  if (item.status === 'deleted') {
    return false;
  }
  if (me > 0 && me === owner) {
    return true;
  }
  if (item.status !== 'approved') {
    return false;
  }
  if (item.visibility === 'public') {
    return true;
  }
  if (item.visibility === 'friends' && me > 0 && getFriendStatus(me, owner) === 'accepted') {
    return true;
  }
  return false;
}

function visibilityText(value) {
  if (value === 'friends') {
    return 'Bạn bè';
  }
  if (value === 'me') {
    return 'Chỉ mình tôi';
  }
  return 'Công khai';
}

function statusText(value) {
  if (value === 'approved') {
    return 'Đã duyệt';
  }
  if (value === 'rejected') {
    return 'Bị từ chối';
  }
  if (value === 'needs_edit') {
    return 'Cần chỉnh sửa';
  }
  if (value === 'deleted') {
    return 'Đã xoá';
  }
  return 'Chờ duyệt';
}

function mediaTypeText(value) {
  if (value === 'image') {
    return 'Ảnh';
  }
  if (value === 'video') {
    return 'Video';
  }
  if (value === 'link') {
    return 'Liên kết';
  }
  return 'Không có';
}

function getAuthorName(id) {
  var name = getUserField(id, 'name');
  if (name === '') {
    return 'Người dùng';
  }
  return name;
}

function renderPostMedia(item, parent) {
  if (item.mediaType === 'none' || item.mediaUrl === '') {
    return;
  }
  var box = createEl('div', 'media', '');
  if (item.mediaType === 'image') {
    var image = createEl('img', '', '');
    image.src = item.mediaUrl;
    image.alt = 'Ảnh đính kèm';
    if (item.title) {
      image.alt = item.title;
    }
    box.appendChild(image);
  } else if (item.mediaType === 'video') {
    var player;
    if (containsText(item.mediaUrl.toLowerCase(), '.mp4')) {
      player = createEl('object', '', '');
      player.setAttribute('data', item.mediaUrl);
    } else {
      player = createEl('iframe', '', '');
      player.src = item.mediaUrl;
    }
    player.setAttribute('width', '560');
    player.setAttribute('height', '315');
    box.appendChild(player);
  } else {
    var link = makeLink(item.mediaUrl, 'Mở liên kết đính kèm', '');
    link.setAttribute('target', '_blank');
    box.appendChild(link);
  }
  parent.appendChild(box);
}

function matchAt(text, word, start) {
  if (start + word.length > text.length) {
    return false;
  }
  for (var j = 0; j < word.length; j++) {
    if (text[start + j] !== word[j]) {
      return false;
    }
  }
  return true;
}

function containsText(text, word) {
  if (word === '') {
    return true;
  }
  for (var i = 0; i < text.length; i++) {
    if (matchAt(text, word, i)) {
      return true;
    }
  }
  return false;
}

function isValidUrl(url) {
  return matchAt(url, 'http://', 0) || matchAt(url, 'https://', 0) || matchAt(url, 'images/', 0);
}

function getTagList(tags) {
  var list = [];
  var tag = '';
  var spaces = '';
  for (var i = 0; i <= tags.length; i++) {
    if (i === tags.length || tags[i] === ',') {
      if (tag !== '') {
        list[list.length] = tag.toLowerCase();
      }
      tag = '';
      spaces = '';
    } else if (tags[i] === ' ') {
      spaces = spaces + ' ';
    } else {
      if (tag !== '') {
        tag = tag + spaces;
      }
      tag = tag + tags[i];
      spaces = '';
    }
  }
  return list;
}

function renderTags(tags, parent) {
  var list = getTagList(tags);
  if (list.length === 0) {
    return;
  }
  var box = createEl('div', 'tags', '');
  for (var i = 0; i < list.length; i++) {
    box.appendChild(createEl('span', 'tag', list[i]));
  }
  parent.appendChild(box);
}

function countCommentsForPost(postId) {
  return getCommentsForPost(postId).length;
}

function countOpenReportsFor(targetType, targetId) {
  var total = 0;
  for (var i = 1; i <= getReportCount(); i++) {
    var report = getReport(i);
    if (report !== null && report.targetType === targetType && report.targetId === targetId && report.status === 'open') {
      total++;
    }
  }
  return total;
}

function closeReportsFor(targetType, targetId) {
  for (var i = 1; i <= getReportCount(); i++) {
    var report = getReport(i);
    if (report !== null && report.targetType === targetType && report.targetId === targetId && report.status === 'open') {
      setValue('report_' + i + '_status', 'resolved');
    }
  }
}

function hideModLinks() {
  if (isModerator()) {
    return;
  }
  var items = document.getElementsByClassName('mod-only');
  for (var i = 0; i < items.length; i++) {
    items[i].style.display = 'none';
  }
}

function openPost(id) {
  setValue('selectedPost', id);
  window.location = 'post.html';
}

function openUser(id) {
  setValue('selectedUser', id);
  window.location = 'profile.html';
}

function selectOwnProfile() {
  setValue('selectedUser', getCurrentUserId());
}

function openEditPost(id) {
  setValue('editPost', id);
  window.location = 'post-form.html';
}

function openEditResource(id) {
  setValue('editResource', id);
  window.location = 'resources.html';
}

function startNewPost() {
  removeValue('editPost');
  window.location = 'post-form.html';
}

function startNewResource() {
  removeValue('editResource');
  window.location = 'resources.html';
}

function logout() {
  removeValue('currentUser');
  removeValue('selectedUser');
  removeValue('editPost');
  removeValue('editResource');
  alert('Bạn đã đăng xuất.');
  window.location = 'index.html';
}

function submitReportFor(targetType, targetId, ownerId) {
  if (!isLoggedIn()) {
    alert('Bạn cần đăng nhập để báo cáo nội dung.');
    return;
  }
  var me = getCurrentUserId();
  if (me === ownerId) {
    alert('Bạn không thể báo cáo nội dung của chính mình.');
    return;
  }
  if (hasOpenReport(me, targetType, targetId)) {
    alert('Bạn đã báo cáo nội dung này và đang chờ xử lý.');
    return;
  }
  var reason = prompt('Nhập lý do báo cáo nội dung này:');
  if (reason === null || reason === '') {
    return;
  }
  var id = nextId('report_count');
  setValue('report_' + id + '_reporter', me);
  setValue('report_' + id + '_targetType', targetType);
  setValue('report_' + id + '_targetId', targetId);
  setValue('report_' + id + '_reason', reason);
  setValue('report_' + id + '_status', 'open');
  alert('Đã gửi báo cáo. Kiểm duyệt viên sẽ xem xét nội dung này.');
}

function renderHeader() {
  var header = document.getElementById('site-header');
  if (header === null) {
    return;
  }
  clearEl(header);

  var inner = createEl('div', 'wrapper header-inner', '');
  var brand = makeLink('index.html', 'Fomi', 'brand');
  inner.appendChild(brand);

  var menu = createEl('div', 'menu', '');
  menu.appendChild(makeLink('index.html', 'Trang chủ', 'menu-link'));
  menu.appendChild(makeLink('resources.html', 'Tài liệu', 'menu-link'));

  if (isLoggedIn()) {
    var profileLink = makeLink('profile.html', 'Trang cá nhân', 'menu-link');
    profileLink.setAttribute('onclick', 'selectOwnProfile()');
    menu.appendChild(profileLink);

    if (isModerator()) {
      menu.appendChild(makeLink('mod.html', 'Kiểm duyệt', 'menu-link'));
    }

    var hello = createEl('span', 'menu-hello', 'Xin chào, ' + getCurrentUser().name);
    menu.appendChild(hello);

    var logoutLink = makeLink('#', 'Đăng xuất', 'menu-link');
    logoutLink.setAttribute('onclick', 'logout(); return false;');
    menu.appendChild(logoutLink);
  } else {
    menu.appendChild(makeLink('login.html', 'Đăng nhập', 'menu-link'));
    menu.appendChild(makeLink('register.html', 'Đăng ký', 'menu-link'));
  }

  inner.appendChild(menu);
  inner.appendChild(createEl('div', 'clear', ''));
  header.appendChild(inner);
}

function renderFooter() {
  var footer = document.getElementById('site-footer');
  if (footer === null) {
    return;
  }
  clearEl(footer);
  var inner = createEl('div', 'wrapper footer', '');
  inner.appendChild(createEl('p', '', 'Fomi - Website thảo luận và chia sẻ tài nguyên học tập.'));
  inner.appendChild(createEl('p', '', 'Đồ án môn Nền tảng phát triển web - HTML, CSS, JavaScript thuần.'));
  footer.appendChild(inner);
}

renderHeader();
renderFooter();
hideModLinks();
