(() => {
  function generateId() {
    // UUIDv7: timestamp-based, sortable
    var timestamp = Date.now();
    var bytes = new Uint8Array(16);
    bytes[0] = (timestamp / 1099511627776) & 0xff;
    bytes[1] = (timestamp / 4294967296) & 0xff;
    bytes[2] = (timestamp / 16777216) & 0xff;
    bytes[3] = (timestamp / 65536) & 0xff;
    bytes[4] = (timestamp / 256) & 0xff;
    bytes[5] = timestamp & 0xff;
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(bytes.subarray(6));
    } else {
      for (var i = 6; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x70;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    var hex = Array.from(bytes).map(function(b) { return b.toString(16).padStart(2, '0'); }).join('');
    return hex.slice(0,8) + '-' + hex.slice(8,12) + '-' + hex.slice(12,16) + '-' + hex.slice(16,20) + '-' + hex.slice(20);
  }

  var MAX_RESPONSE_LENGTH = 2000;

  function postMessageToWebview(message) {
    try {
      window.ReactNativeWebView.postMessage(JSON.stringify(message));
    } catch (e) {}
  }

  function truncate(value) {
    if (typeof value !== 'string') return value;
    if (value.length <= MAX_RESPONSE_LENGTH) return value;
    return value.substring(0, MAX_RESPONSE_LENGTH) + '...[truncated]';
  }

  function onIGActivity(url, status, request, response) {
    try {
      var activity = {
        type: 'INSTAGRAM_ACTIVITY_LOG',
        time: new Date().toISOString(),
        id: generateId(),
        url: url,
        status: status,
        request: request,
        response: truncate(response),
      };
      postMessageToWebview(activity);
    } catch (e) {}
  }

  // Intercept XMLHttpRequest
  function listenXHR() {
    var origOpen = XMLHttpRequest.prototype.open;
    var origSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function (method, url) {
      this._smolgramUrl = url;
      this._smolgramMethod = method;
      return origOpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function (data) {
      var self = this;
      var requestData = {};
      try {
        if (data) requestData = Object.fromEntries(new URLSearchParams(decodeURI(data)));
      } catch (e) {
        requestData = { raw: String(data).substring(0, 500) };
      }

      this.addEventListener('loadend', function () {
        try {
          onIGActivity(self._smolgramUrl, self.status, requestData, self.response);
        } catch (e) {}
      });
      return origSend.apply(this, arguments);
    };
  }

  // Intercept fetch API
  function listenFetch() {
    var originalFetch = window.fetch;
    window.fetch = function () {
      var url = arguments[0];
      var options = arguments[1] || {};
      var fetchUrl = typeof url === 'string' ? url : (url && url.url ? url.url : String(url));
      var requestBody = options.body || '';

      return originalFetch.apply(this, arguments).then(function (response) {
        var cloned = response.clone();
        cloned.text().then(function (body) {
          try {
            onIGActivity(fetchUrl, response.status, requestBody, truncate(body));
          } catch (e) {}
        }).catch(function() {});
        return response;
      }).catch(function (err) {
        throw err;
      });
    };
  }

  function getInstagramUserDetails() {
    var intervalRef;
    var attempts = 0;
    var maxAttempts = 60; // 30 seconds at 500ms intervals
    function check() {
      attempts++;
      if (attempts > maxAttempts) {
        clearInterval(intervalRef);
        return;
      }
      try {
        if (window._sharedData && window._sharedData.config && window._sharedData.config.viewer) {
          var viewer = window._sharedData.config.viewer;
          postMessageToWebview({
            type: 'INSTAGRAM_USER_DETAILS',
            instagramUserDetails: {
              instagramId: viewer.id,
              instagramHandle: viewer.username,
            },
          });
          clearInterval(intervalRef);
        }
      } catch (e) {}
    }
    intervalRef = setInterval(check, 500);
  }

  if (!window.SMOLGRAM_SCRIPT_LOADED) {
    window.SMOLGRAM_SCRIPT_LOADED = true;
    listenXHR();
    listenFetch();
    if (window.SMOLGRAM_SHOULD_GET_INSTAGRAM_USER_DETAILS) {
      getInstagramUserDetails();
    }
  }
})();
