#!/bin/sh
# Manual restart of Shushmor progress API.
/bin/systemctl restart shushmor-progress
sleep 2
/bin/systemctl is-active shushmor-progress
