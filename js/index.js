// goTop

$(function () {
	$('#BackTop').click(function () {
		$('html,body').animate({
			scrollTop: 0
		}, 333);
	});
	$(window).scroll(function () {
		if ($(this).scrollTop() > 300) {
			$('#BackTop').fadeIn(222);
		} else {
			$('#BackTop').stop().fadeOut(222);
		}
	}).scroll();
});

//選單過濾

$(function () {
	// init Isotope — 與 Masonry 使用相同欄寬設定，避免切換分頁跑版
	var $grid = $('.grid').isotope({
		layoutMode: 'masonry',
		masonry: {
			columnWidth: '.grid-sizer',
			gutter: '.gutter-sizer'
		},
		itemSelector: '.grid-item',
		percentPosition: true
	});

	// Relayout as images load so items get correct heights
	var layoutTimer;
	$grid.imagesLoaded().progress(function () {
		clearTimeout(layoutTimer);
		layoutTimer = setTimeout(function () {
			$grid.isotope('layout');
		}, 200);
	});

	function renderThreeFacade($card) {
		if ($card.find('.three-facade').length > 0) return;
		var titleZh = $card.attr('data-three-title') || '3D 互動作品';
		var titleEn = $card.attr('data-three-title-en') || titleZh;
		var tech = $card.attr('data-three-tech') || 'WebGL / 3D';
		var thumb = $card.attr('data-three-thumb') || '';
		var imgHtml = thumb
			? '<img class="three-facade-img" src="' + thumb + '" alt="' + titleZh + '" loading="lazy" decoding="async" />'
			: '';
		$card.prepend(
			'<div class="three-facade" role="button" tabindex="0">' +
			imgHtml +
			'<div class="three-facade-overlay">' +
			'<span class="three-facade-tech">' + tech + '</span>' +
			'<h3 class="three-facade-title"><span class="lang-zh">' + titleZh + '</span><span class="lang-en">' + titleEn + '</span></h3>' +
			'<button type="button" class="three-facade-btn"><i class="fa fa-play" aria-hidden="true"></i> <span class="lang-zh">啟動 3D 互動</span><span class="lang-en">Launch 3D</span></button>' +
			'</div>' +
			'</div>'
		);
	}

	function mountThreeIframe($card) {
		if ($card.data('threeMounted')) return;
		var src = $card.attr('data-three-src');
		if (!src) return;
		var title = $card.attr('data-three-title') || '3D Interactive';
		$card.data('threeMounted', true);
		$card.find('.three-facade').remove();
		$card.prepend('<iframe src="' + src + '" frameborder="0" title="' + title + '"></iframe>');
		if ($card.find('.three-scroll-btns').length === 0) {
			$card.append(
				'<div class="three-scroll-btns">' +
				'<button class="three-scroll-up">&#9650;</button>' +
				'<button class="three-scroll-down">&#9660;</button>' +
				'</div>'
			);
		}
	}

	function unmountAllThreeIframes() {
		$('.grid-item.three[data-three-src]').each(function () {
			var $card = $(this);
			if (!$card.data('threeMounted')) return;
			$card.data('threeMounted', false);
			$card.find('iframe').remove();
			$card.find('.three-scroll-btns').remove();
			renderThreeFacade($card);
		});
	}

	// 初始化 3D Click-to-Play Facades（搭配實機截圖，避免同時載入 10 個 WebGL 造成卡頓或黑屏）
	$('.grid-item.three[data-three-src]').each(function () {
		renderThreeFacade($(this));
	});
	$grid.isotope('layout');

	// 點擊任何 3D 預覽圖 -> 在導覽列下方全版展示，並可透過「返回 3D 預覽」退回
	$(document).on('click', '.three-facade', function () {
		var $card = $(this).closest('.grid-item.three');
		var filterSelector = $card.attr('data-three-filter');
		if (filterSelector) {
			applyPortfolioFilter(filterSelector, true);
			$('html, body').animate({ scrollTop: $('.portfolio-content').offset().top - 4 }, 260);
		} else {
			mountThreeIframe($card);
		}
	});

	$(document).on('click', '#three-back-btn', function () {
		unmountAllThreeIframes();
		applyPortfolioFilter('.three', false);
		$('html, body').animate({ scrollTop: $('.portfolio-content').offset().top - 12 }, 260);
	});

	function applyPortfolioFilter(filterValue, isFullbleed) {
		if (!filterValue) return;
		if (filterValue === '.bio') {
			$('.bio').show();
		}
		if (!isFullbleed) {
			unmountAllThreeIframes();
		}
		var isHomeAll = filterValue === '*:not(.bio)';
		$('body').toggleClass('is-filtered', !isHomeAll && !isFullbleed);
		$('body').toggleClass('three-fullbleed', !!isFullbleed);

		if (isFullbleed) {
			$(filterValue).each(function () {
				mountThreeIframe($(this));
			});
		}

		$grid.isotope({ filter: filterValue });
		$grid.one('arrangeComplete', function () {
			if (isFullbleed) {
				$('.grid').css('height', 'auto');
			}
			setTimeout(function () {
				$('.three iframe').each(function () {
					try {
						this.contentWindow.dispatchEvent(new Event('resize'));
					} catch (e) {}
				});
			}, 60);
		});
	}

	// filter items on header, hero CTA, or featured card click
	$('header').on('click', 'a', function () {
		var filterValue = $(this).attr('data-filter');
		if (!filterValue) return;
		var isFullbleed = $(this).attr('data-fullbleed') === 'true';
		applyPortfolioFilter(filterValue, isFullbleed);
	});

	$(document).on('click', '.js-hero-filter, .js-featured-launch', function () {
		var filterValue = $(this).attr('data-filter');
		var isFullbleed = $(this).attr('data-fullbleed') === 'true';
		applyPortfolioFilter(filterValue, isFullbleed);
		$('html, body').animate({ scrollTop: $('.portfolio-content').offset().top - 12 }, 320);
	});

	// 支援從遊戲返回時直接定位到 3D 或熊出沒區塊 (#three / #bear3d)
	if (window.location.hash === '#three' || window.location.hash === '#bear3d') {
		var isHashFullbleed = window.location.hash === '#bear3d';
		var initFilter = isHashFullbleed ? '.bear3d' : '.three';
		applyPortfolioFilter(initFilter, isHashFullbleed);
	}
});

//時間軸data

// timeline 動畫（初始化由 inline script 的 redrawTimeline 負責）
$(document).ready(function () {
	$("#myTimeline article").addClass("animate__animated animate__tada");
});

// timeline選單捲動

$(document).ready(function () {
	$('#timeline-menu a').click(function () {
		var y = $(this).attr('href');
		$('html, body').animate({
			scrollTop: $(y).offset().top
		}, 300);
	})
});

//about me顯示
$(document).ready(function () {
	$('.bio').hide();
	$('header ul a#me').click(function () {
		$('.bio').show();
	});
});

//螢幕寬度大於768px，skrollr.js執行，切換3d欄位寬度
$(document).ready(function () {
	if ($(window).width() > 768) {
		skrollr.init({
			forceHeight: false
		});
	} else {
		$('.grid-item.three').removeClass('grid-item--width4').addClass('grid-item--width2');
	}
});

//手機menu圖示切換
$(document).ready(function () {
	$('#menu .fa').click(function () {
		if ($(this).hasClass('fa-bars')) {
			$(this).removeClass('fa-bars').addClass('fa-times-circle');
		} else {
			$(this).removeClass('fa-times-circle').addClass('fa-bars');
		}

	});
});

//bs tooltip
$(document).ready(function () {
	var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'))
	tooltipTriggerList.map(function (tooltipTriggerEl) {
		return new bootstrap.Tooltip(tooltipTriggerEl)
	})
});

// 手機版 3D 滾動按鈕 & 圖片卡片 Hover 標題遮罩
$(document).ready(function () {
	$('.grid-item > a[data-fancybox]').each(function () {
		var $a = $(this);
		if ($a.find('.card-hover-title').length > 0) return;
		var titleZh = ($a.attr('data-title-zh') || '').trim();
		var titleEn = ($a.attr('data-title-en') || '').trim();
		if (!titleZh && !titleEn) {
			var href = $a.attr('href') || '';
			var isVideo = href.indexOf('youtube.com') !== -1 || href.indexOf('youtu.be') !== -1;
			if (!isVideo) {
				var raw = href.split('/').pop().replace(/\.[^.]+$/, '');
				titleZh = raw.replace(/[-_]\d{10,}$/, '').replace(/_/g, ' ').trim();
			}
		}
		if (titleZh || titleEn) {
			var zhText = titleZh || titleEn;
			var enText = titleEn || titleZh;
			$a.append(
				'<span class="card-hover-title">' +
				'<span class="lang-zh">' + zhText + '</span>' +
				'<span class="lang-en">' + enText + '</span>' +
				'</span>'
			);
		}
	});

	$('.grid-item.three').has('iframe').append(
		'<div class="three-scroll-btns">' +
		'<button class="three-scroll-up">&#9650;</button>' +
		'<button class="three-scroll-down">&#9660;</button>' +
		'</div>'
	);
	$(document).on('click', '.three-scroll-up', function () {
		$('html, body').animate({ scrollTop: $(window).scrollTop() - 520 }, 300);
	});
	$(document).on('click', '.three-scroll-down', function () {
		$('html, body').animate({ scrollTop: $(window).scrollTop() + 520 }, 300);
	});
	// Featured Works Carousel (auto-play, arrows, dots, touch swipe)
	(function initFeaturedCarousel() {
		var wrap = document.getElementById('featured-carousel');
		if (!wrap) return;
		var track = wrap.querySelector('.featured-track');
		var cards = wrap.querySelectorAll('.featured-card');
		var prevBtn = wrap.querySelector('.featured-prev');
		var nextBtn = wrap.querySelector('.featured-next');
		var dotsWrap = wrap.querySelector('.featured-dots');
		if (!track || !cards.length) return;

		var index = 0;
		var timer = null;

		function getMaxIndex() {
			return Math.max(0, cards.length - 1);
		}

		function renderDots() {
			if (!dotsWrap) return;
			var maxIdx = getMaxIndex();
			dotsWrap.innerHTML = '';
			for (var i = 0; i <= maxIdx; i++) {
				var dot = document.createElement('button');
				dot.type = 'button';
				dot.className = 'featured-dot' + (i === index ? ' is-active' : '');
				dot.setAttribute('aria-label', '第 ' + (i + 1) + ' 頁');
				(function (targetIdx) {
					dot.addEventListener('click', function () {
						goTo(targetIdx);
						restartTimer();
					});
				})(i);
				dotsWrap.appendChild(dot);
			}
		}

		function updatePosition() {
			var maxIdx = getMaxIndex();
			if (index > maxIdx) index = maxIdx;
			if (index < 0) index = 0;
			track.style.transform = 'translate3d(' + (-index * 100) + '%, 0, 0)';
			if (dotsWrap) {
				var dots = dotsWrap.querySelectorAll('.featured-dot');
				dots.forEach(function (d, i) {
					d.classList.toggle('is-active', i === index);
				});
			}
		}

		function goTo(target) {
			var maxIdx = getMaxIndex();
			if (target > maxIdx) index = 0;
			else if (target < 0) index = maxIdx;
			else index = target;
			updatePosition();
		}

		function restartTimer() {
			if (timer) clearInterval(timer);
			timer = setInterval(function () {
				goTo(index + 1);
			}, 4500);
		}

		if (prevBtn) {
			prevBtn.addEventListener('click', function () {
				goTo(index - 1);
				restartTimer();
			});
		}
		if (nextBtn) {
			nextBtn.addEventListener('click', function () {
				goTo(index + 1);
				restartTimer();
			});
		}

		wrap.addEventListener('mouseenter', function () {
			if (timer) clearInterval(timer);
		});
		wrap.addEventListener('mouseleave', restartTimer);

		var touchStartX = 0;
		wrap.addEventListener('touchstart', function (e) {
			touchStartX = e.touches[0].clientX;
			if (timer) clearInterval(timer);
		}, { passive: true });
		wrap.addEventListener('touchend', function (e) {
			var dx = e.changedTouches[0].clientX - touchStartX;
			if (Math.abs(dx) > 40) {
				goTo(dx < 0 ? index + 1 : index - 1);
			}
			restartTimer();
		}, { passive: true });

		window.addEventListener('resize', function () {
			renderDots();
			updatePosition();
		});

		renderDots();
		updatePosition();
		restartTimer();
	})();

	// iOS Safari :active 不可靠，用 touchstart/touchend 模擬按壓變色
	$(document).on('touchstart', '.three-scroll-btns button', function () {
		$(this).addClass('is-active');
	}).on('touchend touchcancel', '.three-scroll-btns button', function () {
		$(this).removeClass('is-active');
	});
});

// Fancybox 雙語 caption：每次開啟時依當前語言讀取，不用快取值，且不自動隱藏說明欄
$.fancybox.defaults.idleTime = false;
$.fancybox.defaults.buttons = ['zoom', 'slideShow', 'fullScreen', 'thumbs', 'close'];

function buildFancyboxBilingualCaption(el) {
	if (!el) return '';
	var isEn = document.documentElement.classList.contains('lang-en');
	var desc = isEn
		? (el.dataset.captionEn || el.dataset.captionZhBackup || el.dataset.caption || '')
		: (el.dataset.captionZhBackup || el.dataset.caption || '');
	// 標題：優先用 titleZh/titleEn，影片連結不用路徑當備援
	var href = el.getAttribute('href') || '';
	var isVideo = href.indexOf('youtube.com') !== -1 || href.indexOf('youtu.be') !== -1;
	var filename = isVideo ? '' : (href.split('/').pop().replace(/\.[^.]+$/, '') || '');
	var title = isEn
		? (el.dataset.titleEn || el.dataset.titleZh || filename)
		: (el.dataset.titleZh || filename);
	var linkUrl = el.dataset.linkUrl || '';
	var linkBtn = linkUrl
		? '<a href="' + linkUrl + '" target="_blank" rel="noopener" class="fb-visit-btn">' +
		  '<span class="lang-zh">開啟網站</span><span class="lang-en">Visit Site</span></a>'
		: '';
	var body = '';
	if (title) {
		body = '<strong class="fb-caption-title">' + title + '</strong>' +
			(desc ? '<br><span class="fb-caption-desc">' + desc + '</span>' : '');
	} else {
		body = desc;
	}
	return body + (linkBtn ? '<br>' + linkBtn : '');
}

$.fancybox.defaults.caption = function (instance, item) {
	var el = item.opts.$orig && item.opts.$orig[0];
	return buildFancyboxBilingualCaption(el);
};

// 確保即使 <a data-caption="..."> 存在，Fancybox 仍一律顯示雙語「標題 + 說明」
$(document).on('beforeLoad.fb', function (e, instance, slide) {
	var el = slide && slide.opts && slide.opts.$orig && slide.opts.$orig[0];
	if (el) {
		slide.opts.caption = buildFancyboxBilingualCaption(el);
	}
});

