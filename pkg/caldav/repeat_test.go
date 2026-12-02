// Vikunja is a to-do list application to facilitate your life.
// Copyright 2018-present Vikunja and contributors. All rights reserved.
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

package caldav

import (
	"testing"
	"time"

	"code.vikunja.io/api/pkg/models"
	"github.com/stretchr/testify/require"
)

func Test_getRruleFromInterval(t *testing.T) {
	tests := []struct {
		name         string
		interval     int64
		wantFreq     string
		wantInterval int64
	}{
		{"seconds", 435, "SECONDLY", 435},
		{"minutes", 120, "MINUTELY", 2},
		{"hours", 7200, "HOURLY", 2},
		{"daily", 86400, "DAILY", 1},
		{"weekly", 1209600, "WEEKLY", 2},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			gotFreq, gotInterval := getRruleFromInterval(tt.interval)
			if gotFreq != tt.wantFreq || gotInterval != tt.wantInterval {
				t.Errorf("getRruleFromInterval() = %s,%d; want %s,%d", gotFreq, gotInterval, tt.wantFreq, tt.wantInterval)
			}
		})
	}
}

func TestParseTaskRecurrence(t *testing.T) {
	for _, tc := range []struct {
		rule    string
		seconds int64
		mode    models.TaskRepeatMode
		ok      bool
	}{
		{"FREQ=DAILY", 86400, models.TaskRepeatModeDefault, true},
		{"INTERVAL=2;FREQ=WEEKLY", 1209600, models.TaskRepeatModeDefault, true},
		{"FREQ=MONTHLY;BYMONTHDAY=15", 0, models.TaskRepeatModeMonth, true},
		{"FREQ=DAILY;COUNT=4", 0, models.TaskRepeatModeDefault, false},
		{"FREQ=WEEKLY;BYDAY=MO,WE", 0, models.TaskRepeatModeDefault, false},
		{"FREQ=WEEKLY;INTERVAL=9223372036854775807", 0, models.TaskRepeatModeDefault, false},
	} {
		t.Run(tc.rule, func(t *testing.T) {
			content := "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VTODO\r\nSUMMARY:Example\r\nDUE:20261215T120000Z\r\nRRULE:" + tc.rule + "\r\nEND:VTODO\r\nEND:VCALENDAR\r\n"
			task, props, err := ParseTaskFromVTODO(content)
			require.NoError(t, err)
			require.Equal(t, time.Date(2026, 12, 15, 12, 0, 0, 0, time.UTC), task.DueDate.UTC())
			require.Equal(t, tc.seconds, task.RepeatAfter)
			require.Equal(t, tc.mode, task.RepeatMode)
			require.Equal(t, tc.ok, props.Recurrence)
		})
	}
}
