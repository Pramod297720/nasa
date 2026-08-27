// src/utils/cookieUtils.js

export function setCookie(name, value, expires, unit = "minutes") {
    const d = new Date();

    if (unit === "minutes") {
        d.setTime(d.getTime() + (expires * 60 * 1000));
    } else if (unit === "seconds") {
        d.setTime(d.getTime() + (expires * 1000));
    } else if (unit === "hours") {
        d.setTime(d.getTime() + (expires * 60 * 60 * 1000));
    } else if (unit === "days") {
        d.setTime(d.getTime() + (expires * 24 * 60 * 60 * 1000));
    }

    const expiresStr = "expires=" + d.toUTCString();
    document.cookie = `${name}=${value};${expiresStr};path=/`;
}

export function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
        return parts.pop().split(';').shift();
    }
    return null;
}

export function deleteCookie(name) {
    setCookie(name, "", -1);
}
