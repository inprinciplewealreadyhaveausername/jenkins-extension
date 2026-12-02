/*
 * Jenkins: show the "Replay" sidebar button while a build is still running.
 *
 * Jenkins hides the native Replay icon while a run is building, but the
 * /replay endpoint still works. This script adds our own button whenever the
 * native one is missing. After the build finished and the page is reloaded,
 * the native button is back and ours is skipped.
 */
(function () {
    "use strict";

    function notify(message) {
        if (window.notificationBar && typeof window.notificationBar.show === "function") {
            window.notificationBar.show(message, window.notificationBar.ERROR);
        } else {
            alert(message);
        }
    }

    function errorMessage(response) {
        if (response.status === 404) {
            return "Replay is not available for this build (not a Pipeline run?).";
        }
        if (response.status === 403 || /\/login\b/.test(response.url)) {
            return "Replay failed: you may lack the permission to replay this build.";
        }
        return "Replay failed (HTTP " + response.status + "). " +
            "The build may not exist or you may lack the user rights.";
    }

    function onClick(e) {
        // Leave ctrl/shift/middle clicks (new tab/window) to the browser.
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        var url = e.currentTarget.getAttribute("href");
        fetch(url, { credentials: "same-origin" })
            .then(function (response) {
                if (response.ok && !/\/login\b/.test(response.url)) {
                    window.location.href = url;
                } else {
                    notify(errorMessage(response));
                }
            })
            .catch(function (err) {
                notify("Replay failed: " + err.message);
            });
    }

    function addReplayButton() {
        var consoleTask = document.querySelector('a[href$="/console"]');
        if (!consoleTask) return;
        if (document.querySelector('a[href$="/replay"]')) return; // native or ours already present

        var replayUrl = consoleTask.getAttribute("href").replace(/\/console$/, "/replay");

        var taskDiv = document.createElement("div");
        taskDiv.className = "task replay-task";
        taskDiv.innerHTML =
            '<span class="task-link-wrapper">' +
            '  <a href="' + replayUrl + '" class="task-link task-link-no-confirm">' +
            '    <span class="task-icon-link">' +
            '      <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 512 512">' +
            '        <path d="M448 256L272 88v96C103.57 184 64 304.77 64 424c48.61-62.24 91.6-96 208-96v96z"' +
            '              fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="32"></path>' +
            '      </svg>' +
            '    </span>' +
            '    <span class="task-link-text">Replay</span>' +
            '  </a>' +
            '</span>';
        taskDiv.querySelector("a").addEventListener("click", onClick);

        var stepsLink = document.querySelector('a[href$="/flowGraphTable"], a[href$="/flowGraphTable/"]');
        var stepsTask = stepsLink && stepsLink.closest(".task");
        if (stepsTask) {
            stepsTask.before(taskDiv);
            return;
        }
        var consoleTextTask = document.querySelector(".console-text-task");
        (consoleTextTask || consoleTask.closest(".task")).after(taskDiv);
    }

    document.addEventListener("DOMContentLoaded", addReplayButton);
    document.addEventListener("jenkins:loaded", addReplayButton);
})();
