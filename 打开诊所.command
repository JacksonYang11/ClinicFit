#!/bin/zsh
cd "${0:A:h}" || exit 1
if curl --silent --max-time 2 --fail http://127.0.0.1:8076/__local__/health | grep -q 'ClinicFit local preview'; then
    open http://127.0.0.1:8076/
    exit 0
fi
python3 preview.py --open
